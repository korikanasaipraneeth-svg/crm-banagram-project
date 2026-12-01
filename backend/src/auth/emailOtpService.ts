import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { pool, isDbOnline, requireDbOnline, withTransaction } from '../db/client.js';
import { env } from '../config/env.js';
import { EmailService } from '../providers/email/EmailService.js';

export type OtpPurpose = 'LOGIN_2FA' | 'OAUTH_2FA';

export const OTP_LENGTH = 6;
export const OTP_TTL_SECONDS = 300; // 5 minutes
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;
const DB_RATE_LIMIT_WINDOW_MINUTES = 15;
const DB_RATE_LIMIT_MAX_CHALLENGES = 10;

export interface OtpChallengeUser {
  id: string;
  organizationId: string;
  email: string;
  name: string;
  role: string;
}

export interface IssueOtpResult {
  challengeId: string;
  expiresInSeconds: number;
  resendCooldownSeconds: number;
  maskedEmail: string;
}

export interface VerifiedOtpResult {
  challengeId: string;
  userId: string;
  organizationId: string;
  email: string;
  purpose: OtpPurpose;
}

function generateSecureSixDigitOtp(): string {
  // Cryptographically secure 6-digit code in [100000, 999999]
  return String(crypto.randomInt(100000, 1000000));
}

function hashOtp(challengeId: string, userId: string, purpose: OtpPurpose, otp: string): string {
  return crypto
    .createHmac('sha256', env.JWT_SECRET)
    .update(`${challengeId}:${userId}:${purpose}:${otp}`)
    .digest('hex');
}

function constantTimeHashEquals(aHex: string, bHex: string): boolean {
  const aBuf = Buffer.from(aHex, 'hex');
  const bBuf = Buffer.from(bHex, 'hex');
  if (aBuf.length === 0 || aBuf.length !== bBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***';
  if (local.length <= 2) return `${local[0]}***@${domain}`;
  return `${local.slice(0, 2)}${'*'.repeat(Math.min(6, local.length - 2))}@${domain}`;
}

function resolveCompanyLogoPath(): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'frontend', 'public', 'hrx-logo.png'),
    path.resolve(process.cwd(), '..', 'frontend', 'public', 'hrx-logo.png'),
    path.resolve(process.cwd(), 'frontend', 'public', 'hrx-logo-sidebar.jpg'),
    path.resolve(process.cwd(), '..', 'frontend', 'public', 'hrx-logo-sidebar.jpg'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function buildOtpEmailContent(userName: string, otp: string, hasLogo = false): { subject: string; textBody: string; htmlBody: string } {
  const safeName = (userName || 'User').replace(/[<>&"']/g, '');
  const subject = 'TENANTHRX CRM — Your 6-Digit Login Verification Code';
  const textBody = [
    `Hello ${safeName},`,
    '',
    `Your TENANTHRX CRM two-factor authentication verification code is: ${otp}`,
    '',
    'This code expires in 5 minutes and can only be used once.',
    'Never share this code with anyone. TENANTHRX CRM support will never ask for your verification code.',
    '',
    'If you did not attempt to sign in, please reset your password immediately or contact your organization administrator.',
  ].join('\n');

  const logoBlock = hasLogo
    ? `<img src="cid:tenanthrx-logo" alt="TENANTHRX CRM" style="height: 32px; width: auto; display: block; background: #ffffff; padding: 4px 8px; border-radius: 6px; margin-right: 12px;" />`
    : '';

  const htmlBody = `
    <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background: #f8fafc; border-radius: 16px;">
      <div style="background: #0B1F3A; color: #ffffff; padding: 20px 24px; border-radius: 12px 12px 0 0;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse;">
          <tr>
            ${hasLogo ? `<td style="width: 1%; white-space: nowrap; vertical-align: middle;">${logoBlock}</td>` : ''}
            <td style="vertical-align: middle;">
              <h2 style="margin: 0; font-size: 18px; letter-spacing: 0.4px; color: #ffffff;">TENANTHRX CRM &bull; Security Verification</h2>
            </td>
          </tr>
        </table>
      </div>
      <div style="background: #ffffff; padding: 28px 24px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px; color: #0f172a;">
        <p style="margin: 0 0 14px; font-size: 14px;">Hello <strong>${safeName}</strong>,</p>
        <p style="margin: 0 0 18px; font-size: 14px; color: #475569;">Use the six-digit verification code below to complete your sign-in:</p>
        <div style="text-align: center; margin: 22px 0; padding: 16px; background: #f1f5f9; border: 1px dashed #94a3b8; border-radius: 12px;">
          <span style="font-family: 'Courier New', monospace; font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #0B1F3A;">${otp}</span>
        </div>
        <p style="margin: 0 0 10px; font-size: 13px; color: #475569;">This code expires in <strong>5 minutes</strong> and is valid for a single use.</p>
        <p style="margin: 0 0 14px; font-size: 12px; color: #b91c1c; font-weight: 600;">Security Notice: Do not share this code with anyone.</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 18px 0;" />
        <p style="margin: 0; font-size: 11px; color: #64748b;">If you did not initiate this login, reset your password immediately or contact your organization administrator.</p>
      </div>
    </div>
  `;

  return { subject, textBody, htmlBody };
}

export class EmailOtpService {
  /**
   * Database-backed rate limit & periodic expired-challenge cleanup.
   */
  private static async enforceDbRateLimit(email: string): Promise<void> {
    if (!isDbOnline()) return;

    // Best-effort cleanup of expired pending challenges older than 1 hour
    await pool.query(
      `UPDATE email_otp_challenges
       SET status = 'EXPIRED'
       WHERE status = 'PENDING' AND expires_at < CURRENT_TIMESTAMP`
    );

    const rateRes = await pool.query(
      `SELECT COUNT(*)::int AS cnt
       FROM email_otp_challenges
       WHERE LOWER(email) = $1
         AND created_at > CURRENT_TIMESTAMP - ($2::text || ' minutes')::interval`,
      [email.toLowerCase(), DB_RATE_LIMIT_WINDOW_MINUTES]
    );

    const count = Number(rateRes.rows[0]?.cnt || 0);
    if (count >= DB_RATE_LIMIT_MAX_CHALLENGES) {
      throw {
        status: 429,
        code: 'OTP_RATE_LIMITED',
        message: 'Too many verification code requests. Please wait 15 minutes before trying again.',
      };
    }
  }

  /**
   * Issues a new 6-digit OTP challenge, supersedes any prior PENDING challenge,
   * stores only the HMAC-SHA256 hash in PostgreSQL, and sends the email via Nodemailer.
   */
  static async issueLoginChallenge(
    user: OtpChallengeUser,
    purpose: OtpPurpose = 'LOGIN_2FA',
    meta: { ipAddress?: string; userAgent?: string } = {}
  ): Promise<IssueOtpResult> {
    requireDbOnline('Email OTP 2FA challenge creation');
    await this.enforceDbRateLimit(user.email);

    const challengeId = `otp_${crypto.randomBytes(16).toString('hex')}`;
    const otp = generateSecureSixDigitOtp();
    const otpHash = hashOtp(challengeId, user.id, purpose, otp);

    await withTransaction(async (client) => {
      // Supersede any existing active challenge for this user + purpose
      await client.query(
        `UPDATE email_otp_challenges
         SET status = 'SUPERSEDED'
         WHERE user_id = $1 AND purpose = $2 AND status = 'PENDING'`,
        [user.id, purpose]
      );

      await client.query(
        `INSERT INTO email_otp_challenges
          (id, user_id, organization_id, email, purpose, otp_hash, status, attempts, max_attempts, resend_count, last_sent_at, expires_at, ip_address, user_agent)
         VALUES
          ($1, $2, $3, $4, $5, $6, 'PENDING', 0, $7, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + ($8::text || ' seconds')::interval, $9, $10)`,
        [
          challengeId,
          user.id,
          user.organizationId,
          user.email.toLowerCase(),
          purpose,
          otpHash,
          OTP_MAX_ATTEMPTS,
          OTP_TTL_SECONDS,
          meta.ipAddress || '127.0.0.1',
          meta.userAgent || 'Unknown',
        ]
      );
    });

    const logoPath = resolveCompanyLogoPath();
    const emailContent = buildOtpEmailContent(user.name, otp, Boolean(logoPath));
    const sendRes = await EmailService.send({
      to: user.email,
      subject: emailContent.subject,
      textBody: emailContent.textBody,
      htmlBody: emailContent.htmlBody,
      ...(logoPath
        ? {
            attachments: [
              {
                filename: path.basename(logoPath),
                path: logoPath,
                cid: 'tenanthrx-logo',
                contentType: logoPath.endsWith('.png') ? 'image/png' : 'image/jpeg',
              },
            ],
          }
        : {}),
    });

    if (!sendRes.success) {
      await pool.query(
        `UPDATE email_otp_challenges SET status = 'DELIVERY_FAILED' WHERE id = $1`,
        [challengeId]
      ).catch(() => {});

      throw {
        status: 503,
        code: sendRes.code === 'EMAIL_NOT_CONFIGURED' ? 'SMTP_NOT_CONFIGURED' : 'EMAIL_DELIVERY_FAILED',
        message:
          sendRes.code === 'EMAIL_NOT_CONFIGURED'
            ? 'Email verification is unavailable because SMTP is not configured on the server.'
            : 'Unable to send verification code email. Please try again shortly.',
      };
    }

    return {
      challengeId,
      expiresInSeconds: OTP_TTL_SECONDS,
      resendCooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
      maskedEmail: maskEmail(user.email),
    };
  }

  /**
   * Atomically verifies a 6-digit OTP challenge inside a PostgreSQL transaction
   * using SELECT ... FOR UPDATE to prevent concurrent verification and replay attacks.
   */
  static async verifyChallenge(
    challengeId: string,
    otpInput: string,
    expectedPurpose: OtpPurpose = 'LOGIN_2FA'
  ): Promise<VerifiedOtpResult> {
    requireDbOnline('Email OTP verification');

    const cleanId = (challengeId || '').trim();
    const cleanOtp = (otpInput || '').trim();

    if (!cleanId || !/^otp_[a-f0-9]{32}$/.test(cleanId)) {
      throw { status: 400, code: 'INVALID_CHALLENGE', message: 'Invalid verification challenge.' };
    }
    if (!/^\d{6}$/.test(cleanOtp)) {
      throw { status: 400, code: 'INVALID_OTP_FORMAT', message: 'Please enter a valid 6-digit verification code.' };
    }

    const txResult = await withTransaction(async (client) => {
      const res = await client.query(
        `SELECT id, user_id, organization_id, email, purpose, otp_hash, status, attempts, max_attempts,
                (expires_at <= CURRENT_TIMESTAMP) AS is_expired
         FROM email_otp_challenges
         WHERE id = $1
         FOR UPDATE`,
        [cleanId]
      );

      if (res.rows.length === 0) {
        return { ok: false as const, error: { status: 400, code: 'INVALID_CHALLENGE', message: 'Verification challenge not found or invalid.' } };
      }

      const row = res.rows[0];

      if (row.purpose !== expectedPurpose) {
        return { ok: false as const, error: { status: 400, code: 'INVALID_CHALLENGE_PURPOSE', message: 'Verification challenge purpose mismatch.' } };
      }

      if (row.status === 'CONSUMED') {
        return { ok: false as const, error: { status: 400, code: 'OTP_ALREADY_USED', message: 'This verification code has already been used. Please sign in again.' } };
      }

      if (row.status === 'SUPERSEDED') {
        return { ok: false as const, error: { status: 400, code: 'OTP_SUPERSEDED', message: 'A newer verification code was issued. Please use the latest code.' } };
      }

      if (row.status === 'LOCKED' || row.attempts >= row.max_attempts) {
        if (row.status !== 'LOCKED') {
          await client.query(`UPDATE email_otp_challenges SET status = 'LOCKED' WHERE id = $1`, [cleanId]);
        }
        return { ok: false as const, error: { status: 429, code: 'OTP_MAX_ATTEMPTS', message: 'Maximum verification attempts exceeded. Please sign in again.' } };
      }

      if (row.status !== 'PENDING') {
        return { ok: false as const, error: { status: 400, code: 'OTP_INVALID_STATUS', message: 'Verification challenge is no longer active. Please sign in again.' } };
      }

      if (row.is_expired) {
        await client.query(`UPDATE email_otp_challenges SET status = 'EXPIRED' WHERE id = $1`, [cleanId]);
        return { ok: false as const, error: { status: 400, code: 'OTP_EXPIRED', message: 'Verification code has expired. Please request a new code.' } };
      }

      const candidateHash = hashOtp(row.id, row.user_id, row.purpose, cleanOtp);
      const isMatch = constantTimeHashEquals(candidateHash, row.otp_hash);

      if (!isMatch) {
        const nextAttempts = Number(row.attempts) + 1;
        const nextStatus = nextAttempts >= Number(row.max_attempts) ? 'LOCKED' : 'PENDING';
        await client.query(
          `UPDATE email_otp_challenges SET attempts = $1, status = $2 WHERE id = $3`,
          [nextAttempts, nextStatus, cleanId]
        );

        const remaining = Math.max(0, Number(row.max_attempts) - nextAttempts);
        if (nextStatus === 'LOCKED') {
          return { ok: false as const, error: { status: 429, code: 'OTP_MAX_ATTEMPTS', message: 'Maximum verification attempts exceeded. Please sign in again.' } };
        }
        return {
          ok: false as const,
          error: {
            status: 401,
            code: 'OTP_INCORRECT',
            message: `Incorrect verification code. ${remaining} attempt(s) remaining.`,
          },
        };
      }

      // Single-use consumption
      await client.query(
        `UPDATE email_otp_challenges
         SET status = 'CONSUMED', consumed_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [cleanId]
      );

      return {
        ok: true as const,
        data: {
          challengeId: row.id,
          userId: row.user_id,
          organizationId: row.organization_id,
          email: row.email,
          purpose: row.purpose as OtpPurpose,
        },
      };
    });

    if (!txResult.ok) {
      throw txResult.error;
    }

    return txResult.data;
  }

  /**
   * Resends a fresh 6-digit OTP after enforcing the 60-second cooldown
   * and invalidating the previous PENDING challenge.
   */
  static async resendChallenge(
    challengeId: string,
    meta: { ipAddress?: string; userAgent?: string } = {}
  ): Promise<IssueOtpResult> {
    requireDbOnline('Email OTP resend');

    const cleanId = (challengeId || '').trim();
    if (!cleanId || !/^otp_[a-f0-9]{32}$/.test(cleanId)) {
      throw { status: 400, code: 'INVALID_CHALLENGE', message: 'Invalid verification challenge.' };
    }

    const rowRes = await pool.query(
      `SELECT c.id, c.user_id, c.organization_id, c.email, c.purpose, c.status, c.resend_count,
              EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - c.last_sent_at)) AS elapsed_seconds,
              u.name, u.role, u.status AS user_status
       FROM email_otp_challenges c
       JOIN users u ON u.id = c.user_id
       WHERE c.id = $1`,
      [cleanId]
    );

    if (rowRes.rows.length === 0) {
      throw { status: 400, code: 'INVALID_CHALLENGE', message: 'Verification challenge not found.' };
    }

    const row = rowRes.rows[0];
    if (row.user_status !== 'Active') {
      throw { status: 403, message: 'Account is inactive. Please contact your organization administrator.' };
    }

    if (row.status === 'CONSUMED' || row.status === 'LOCKED') {
      throw { status: 400, code: 'OTP_CANNOT_RESEND', message: 'This verification session can no longer be resent. Please sign in again.' };
    }

    const elapsed = Number(row.elapsed_seconds || 0);
    if (elapsed < OTP_RESEND_COOLDOWN_SECONDS) {
      const waitSeconds = Math.ceil(OTP_RESEND_COOLDOWN_SECONDS - elapsed);
      throw {
        status: 429,
        code: 'OTP_RESEND_COOLDOWN',
        retryAfterSeconds: waitSeconds,
        message: `Please wait ${waitSeconds}s before requesting a new verification code.`,
      };
    }

    return this.issueLoginChallenge(
      {
        id: row.user_id,
        organizationId: row.organization_id,
        email: row.email,
        name: row.name,
        role: row.role,
      },
      row.purpose,
      meta
    );
  }
}
