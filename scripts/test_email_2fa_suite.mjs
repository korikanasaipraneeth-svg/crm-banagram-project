import assert from 'node:assert/strict';
import '../backend/node_modules/dotenv/config.js';
import { pool } from '../backend/dist/db/client.js';
import { AuthService } from '../backend/dist/auth/authService.js';
import { EmailService } from '../backend/dist/providers/email/EmailService.js';

const TEST_EMAIL = 'diana.vance@arsp.internal';
const TEST_PASSWORD = 'Password123!';
const results = [];

function record(name, pass, detail = '') {
  results.push({ name, status: pass ? 'PASS' : 'FAIL', detail });
  console.log(`[${pass ? 'PASS' : 'FAIL'}] ${name}${detail ? ` — ${detail}` : ''}`);
  if (!pass) throw new Error(`Test failed: ${name} (${detail})`);
}

let lastCapturedOtp = null;
let lastCapturedEmail = null;

const testCaptureProvider = {
  async sendEmail(options) {
    lastCapturedEmail = options;
    const match = (options.textBody || '').match(/\b(\d{6})\b/);
    lastCapturedOtp = match ? match[1] : null;
    return { success: true, messageId: `test-msg-${Date.now()}` };
  },
  async verifyConnection() { return true; },
  async getProviderStatus() { return 'CONNECTED'; },
  async healthCheck() { return { status: 'HEALTHY', message: 'Test capture transport' }; },
};

async function run() {
  // Clean up any pre-existing test challenges for TEST_EMAIL
  await pool.query(`DELETE FROM email_otp_challenges WHERE LOWER(email) = $1`, [TEST_EMAIL]);

  // 1. Fail-closed when SMTP is not configured
  EmailService.setProviderOverride(null);
  let smtpErr = null;
  try {
    await AuthService.login({ email: TEST_EMAIL, password: TEST_PASSWORD });
  } catch (e) {
    smtpErr = e;
  }
  record(
    'SMTP unconfigured fails closed (503, no session)',
    smtpErr && smtpErr.status === 503 && smtpErr.code === 'SMTP_NOT_CONFIGURED',
    smtpErr ? `${smtpErr.status} ${smtpErr.code}` : 'No error thrown'
  );

  // Switch to test capture email provider for functional & security tests
  EmailService.setProviderOverride(testCaptureProvider);

  // 2. Login issues OTP challenge without token/session
  const loginRes = await AuthService.login({ email: TEST_EMAIL, password: TEST_PASSWORD });
  record(
    'Login returns requiresOtp=true without JWT token',
    loginRes.success === true && loginRes.requiresOtp === true && !loginRes.token && /^otp_[a-f0-9]{32}$/.test(loginRes.challengeId),
    `challengeId=${loginRes.challengeId}`
  );
  record(
    'OTP never exposed in login API response',
    lastCapturedOtp && !JSON.stringify(loginRes).includes(lastCapturedOtp),
    `captured=${Boolean(lastCapturedOtp)}`
  );

  // 3. OTP stored as HMAC-SHA256 hash only
  const dbRow = await pool.query(`SELECT otp_hash, status, attempts FROM email_otp_challenges WHERE id = $1`, [loginRes.challengeId]);
  record(
    'OTP stored hashed only in PostgreSQL',
    dbRow.rows.length === 1 && /^[a-f0-9]{64}$/.test(dbRow.rows[0].otp_hash) && dbRow.rows[0].otp_hash !== lastCapturedOtp,
    `hashLen=${dbRow.rows[0]?.otp_hash?.length}`
  );

  // 4. Concurrent OTP verification (5 parallel calls -> exactly 1 succeeds, 4 fail)
  const concurrent = await Promise.allSettled(
    Array.from({ length: 5 }, () => AuthService.verifyLoginOtp({ challengeId: loginRes.challengeId, otp: lastCapturedOtp }))
  );
  const fulfilled = concurrent.filter((r) => r.status === 'fulfilled');
  const rejected = concurrent.filter((r) => r.status === 'rejected');
  record(
    'Concurrent OTP verification allows single use only',
    fulfilled.length === 1 && rejected.length === 4 && Boolean(fulfilled[0].value.token),
    `fulfilled=${fulfilled.length}, rejected=${rejected.length}`
  );

  // 5. Reused OTP rejected
  let reuseErr = null;
  try {
    await AuthService.verifyLoginOtp({ challengeId: loginRes.challengeId, otp: lastCapturedOtp });
  } catch (e) {
    reuseErr = e;
  }
  record(
    'Reused OTP rejected (OTP_ALREADY_USED)',
    reuseErr && reuseErr.code === 'OTP_ALREADY_USED',
    reuseErr?.code
  );

  // 6. 5 incorrect attempts lock challenge; 6th attempt (even correct) blocked
  const loginRes2 = await AuthService.login({ email: TEST_EMAIL, password: TEST_PASSWORD });
  const correctOtp2 = lastCapturedOtp;
  const wrongOtp = correctOtp2 === '000000' ? '111111' : '000000';
  for (let a = 1; a <= 4; a++) {
    let err = null;
    try {
      await AuthService.verifyLoginOtp({ challengeId: loginRes2.challengeId, otp: wrongOtp });
    } catch (e) {
      err = e;
    }
    assert.equal(err?.code, 'OTP_INCORRECT', `Attempt ${a} should be OTP_INCORRECT`);
  }
  let lockErr = null;
  try {
    await AuthService.verifyLoginOtp({ challengeId: loginRes2.challengeId, otp: wrongOtp });
  } catch (e) {
    lockErr = e;
  }
  let sixthErr = null;
  try {
    await AuthService.verifyLoginOtp({ challengeId: loginRes2.challengeId, otp: correctOtp2 });
  } catch (e) {
    sixthErr = e;
  }
  record(
    '5 wrong attempts lock challenge & 6th attempt blocked',
    lockErr?.code === 'OTP_MAX_ATTEMPTS' && sixthErr?.code === 'OTP_MAX_ATTEMPTS',
    `5th=${lockErr?.code}, 6th=${sixthErr?.code}`
  );

  // 7. Resend cooldown (<60s) blocked, then allowed after cooldown, and supersedes old OTP
  await pool.query(`DELETE FROM email_otp_challenges WHERE LOWER(email) = $1`, [TEST_EMAIL]);
  const loginRes3 = await AuthService.login({ email: TEST_EMAIL, password: TEST_PASSWORD });
  const oldOtp = lastCapturedOtp;
  let cooldownErr = null;
  try {
    await AuthService.resendLoginOtp({ challengeId: loginRes3.challengeId });
  } catch (e) {
    cooldownErr = e;
  }
  record(
    'Resend before 60s cooldown rejected',
    cooldownErr && cooldownErr.code === 'OTP_RESEND_COOLDOWN',
    cooldownErr?.code
  );

  await pool.query(`UPDATE email_otp_challenges SET last_sent_at = CURRENT_TIMESTAMP - INTERVAL '65 seconds' WHERE id = $1`, [loginRes3.challengeId]);
  const resendRes = await AuthService.resendLoginOtp({ challengeId: loginRes3.challengeId });
  const newOtp = lastCapturedOtp;

  let oldOtpErr = null;
  try {
    await AuthService.verifyLoginOtp({ challengeId: loginRes3.challengeId, otp: oldOtp });
  } catch (e) {
    oldOtpErr = e;
  }
  const newVerifyRes = await AuthService.verifyLoginOtp({ challengeId: resendRes.challengeId, otp: newOtp });
  record(
    'Resend after cooldown invalidates previous OTP and issues working new OTP',
    oldOtpErr?.code === 'OTP_SUPERSEDED' && newVerifyRes.success === true && Boolean(newVerifyRes.token),
    `old=${oldOtpErr?.code}, newToken=${Boolean(newVerifyRes.token)}`
  );

  // 8. Expired OTP rejected
  const loginRes4 = await AuthService.login({ email: TEST_EMAIL, password: TEST_PASSWORD });
  const expOtp = lastCapturedOtp;
  await pool.query(`UPDATE email_otp_challenges SET expires_at = CURRENT_TIMESTAMP - INTERVAL '10 seconds' WHERE id = $1`, [loginRes4.challengeId]);
  let expErr = null;
  try {
    await AuthService.verifyLoginOtp({ challengeId: loginRes4.challengeId, otp: expOtp });
  } catch (e) {
    expErr = e;
  }
  record('Expired OTP rejected (OTP_EXPIRED)', expErr?.code === 'OTP_EXPIRED', expErr?.code);

  // 9. Challenge ID manipulation rejected
  let manipErr = null;
  try {
    await AuthService.verifyLoginOtp({ challengeId: 'otp_invalid_id_123', otp: '123456' });
  } catch (e) {
    manipErr = e;
  }
  record('Manipulated challengeId rejected', manipErr?.code === 'INVALID_CHALLENGE', manipErr?.code);

  // 10. Forgot password compatibility
  const forgotRes = await AuthService.forgotPassword({ email: TEST_EMAIL });
  record('Forgot password flow remains compatible', forgotRes.success === true, forgotRes.message);

  // Cleanup test challenges
  await pool.query(`DELETE FROM email_otp_challenges WHERE LOWER(email) = $1`, [TEST_EMAIL]);
  EmailService.setProviderOverride(null);
  await pool.end();
  console.log(`\nALL ${results.length}/${results.length} EMAIL 2FA SECURITY & FUNCTIONAL TESTS PASSED!`);
}

run().catch(async (err) => {
  console.error('SUITE FAILED:', err);
  await pool.end().catch(() => {});
  process.exit(1);
});
