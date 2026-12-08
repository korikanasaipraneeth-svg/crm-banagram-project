import crypto from 'crypto';
import { pool, getDbStatus, isDbOnline } from '../db/client.js';
import { hashPassword, verifyPassword, generateToken, verifyToken } from './crypto.js';
import { revokeToken, isTokenRevoked, hashToken, revokeAllUserSessions, enforceConcurrentSessionLimit } from './tokenRevocation.js';
import { PlatformService, platformEventEmitter } from '../platform/platformService.js';
import { EmailOtpService } from './emailOtpService.js';

export interface UserRecord {
  id: string;
  organizationId: string;
  name: string;
  firstName?: string;
  lastName?: string;
  email: string;
  phone?: string;
  passwordHash?: string;
  role: string;
  department?: string;
  region?: string;
  status: string;
  createdAt: string;
  lastLoginAt?: string;
  profilePicture?: string;
  customerId?: string;
}

// Initial demo users with pre-hashed 'Password123!'
const DEFAULT_DEMO_HASH = hashPassword('Password123!');

let memoryUsers: UserRecord[] = [
  {
    id: 'u-1',
    organizationId: 'tenant-acme',
    name: 'Diana Vance',
    firstName: 'Diana',
    lastName: 'Vance',
    email: 'diana.vance@arsp.internal',
    passwordHash: DEFAULT_DEMO_HASH,
    role: 'Platform Admin',
    department: 'Executive Infrastructure',
    region: 'Global',
    status: 'Active',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'user-lokesh-gsi',
    organizationId: 'tenant-acme',
    name: 'Ashapu Lokesh',
    firstName: 'Ashapu',
    lastName: 'Lokesh',
    email: 'lokeshashapu@gmail.com',
    passwordHash: DEFAULT_DEMO_HASH,
    role: 'Organization Admin',
    department: 'Enterprise Revenue & Strategy',
    region: 'North America',
    status: 'Active',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'u-2',
    organizationId: 'tenant-acme',
    name: 'Arthur Pendelton',
    firstName: 'Arthur',
    lastName: 'Pendelton',
    email: 'arthur.p@acme.com',
    passwordHash: DEFAULT_DEMO_HASH,
    role: 'Organization Admin',
    department: 'Executive Governance',
    region: 'North America',
    status: 'Active',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'user-dept-head',
    organizationId: 'tenant-acme',
    name: 'Marcus Sterling',
    firstName: 'Marcus',
    lastName: 'Sterling',
    email: 'dept.head@acme.com',
    passwordHash: DEFAULT_DEMO_HASH,
    role: 'Department Head',
    department: 'Enterprise Sales & Revenue',
    region: 'North America',
    status: 'Active',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'user-regional-mgr',
    organizationId: 'tenant-acme',
    name: 'Sophia Chen',
    firstName: 'Sophia',
    lastName: 'Chen',
    email: 'regional.mgr@acme.com',
    passwordHash: DEFAULT_DEMO_HASH,
    role: 'Regional Manager',
    department: 'Commercial Regional Operations',
    region: 'North America',
    status: 'Active',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'user-sales-mgr',
    organizationId: 'tenant-acme',
    name: 'David Kim',
    firstName: 'David',
    lastName: 'Kim',
    email: 'sales.mgr@acme.com',
    passwordHash: DEFAULT_DEMO_HASH,
    role: 'Sales Manager',
    department: 'Enterprise Sales',
    region: 'North America',
    status: 'Active',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'u-liam',
    organizationId: 'tenant-acme',
    name: 'Liam Cooper',
    firstName: 'Liam',
    lastName: 'Cooper',
    email: 'liam.c@acme.com',
    passwordHash: DEFAULT_DEMO_HASH,
    role: 'Sales Executive',
    department: 'Enterprise Sales',
    region: 'North America',
    status: 'Active',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'u-liam',
    organizationId: 'tenant-acme',
    name: 'Liam Cooper',
    firstName: 'Liam',
    lastName: 'Cooper',
    email: 'sales.exec@acme.com',
    passwordHash: DEFAULT_DEMO_HASH,
    role: 'Sales Executive',
    department: 'Enterprise Sales',
    region: 'North America',
    status: 'Active',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'u-sarah',
    organizationId: 'tenant-acme',
    name: 'Sarah Jenkins',
    firstName: 'Sarah',
    lastName: 'Jenkins',
    email: 'sarah.j@acme.com',
    passwordHash: DEFAULT_DEMO_HASH,
    role: 'Team Lead',
    department: 'Enterprise Sales',
    region: 'North America',
    status: 'Active',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'u-team-lead',
    organizationId: 'tenant-acme',
    name: 'Sarah Jenkins',
    firstName: 'Sarah',
    lastName: 'Jenkins',
    email: 'team.lead@acme.com',
    passwordHash: DEFAULT_DEMO_HASH,
    role: 'Team Lead',
    department: 'Enterprise Sales',
    region: 'North America',
    status: 'Active',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'u-7',
    organizationId: 'tenant-acme',
    name: 'Alex Vance',
    firstName: 'Alex',
    lastName: 'Vance',
    email: 'alex.v@acme.com',
    passwordHash: DEFAULT_DEMO_HASH,
    role: 'Sales Executive',
    department: 'Direct Commercial Sales',
    region: 'North America',
    status: 'Active',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'u-8',
    organizationId: 'tenant-acme',
    name: 'Nisha Patel',
    firstName: 'Nisha',
    lastName: 'Patel',
    email: 'nisha.p@acme.com',
    passwordHash: DEFAULT_DEMO_HASH,
    role: 'Business Development Executive',
    department: 'Inbound Lead Generation',
    region: 'North America',
    status: 'Active',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'u-cust-1',
    organizationId: 'tenant-acme',
    name: 'Rachel Green',
    firstName: 'Rachel',
    lastName: 'Green',
    email: 'rachel.green@vertextech.com',
    passwordHash: DEFAULT_DEMO_HASH,
    role: 'Customer / Client',
    department: 'Client Procurement',
    region: 'North America',
    customerId: 'cust-acme-1',
    status: 'Active',
    createdAt: new Date().toISOString(),
  }
];

if (process.env.NODE_ENV === 'production' && process.env.ENABLE_DEMO_AUTH !== 'true') {
  memoryUsers = [];
}

let schemaInitialized = false;

export async function initAuthSchema() {
  if (schemaInitialized || !isDbOnline()) return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(64) PRIMARY KEY,
        organization_id VARCHAR(64) NOT NULL,
        name VARCHAR(255) NOT NULL,
        first_name VARCHAR(128),
        last_name VARCHAR(128),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255),
        role VARCHAR(64) NOT NULL,
        department VARCHAR(128),
        region VARCHAR(128),
        status VARCHAR(32) DEFAULT 'Active',
        customer_id VARCHAR(64),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        last_login_at TIMESTAMP WITH TIME ZONE,
        profile_picture TEXT
      );

      ALTER TABLE users ADD COLUMN IF NOT EXISTS customer_id VARCHAR(64);

      CREATE TABLE IF NOT EXISTS sessions (
        id VARCHAR(64) PRIMARY KEY,
        user_id VARCHAR(64) NOT NULL,
        organization_id VARCHAR(64) NOT NULL,
        token_hash VARCHAR(255) UNIQUE NOT NULL,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        is_revoked BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS password_resets (
        id VARCHAR(64) PRIMARY KEY,
        user_id VARCHAR(64) NOT NULL,
        email VARCHAR(255) NOT NULL,
        token_hash VARCHAR(255) UNIQUE NOT NULL,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        is_used BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_picture TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(64);
    `);
    schemaInitialized = true;
  } catch (err) {
    console.error('[AUTH SCHEMA] Failed to initialize:', err);
  }
}

function isCustomerRoleName(role?: string): boolean {
  const normalized = String(role || '').trim().toLowerCase();
  return normalized === 'customer' || normalized === 'customer / client' || normalized === 'customer account';
}

async function resolveOrLinkCustomerAccount(user: UserRecord): Promise<string | undefined> {
  if (!isCustomerRoleName(user.role)) return user.customerId;
  if (user.customerId) return user.customerId;
  if (user.email.toLowerCase() === 'rachel.green@vertextech.com') {
    user.customerId = 'cust-acme-1';
    return user.customerId;
  }
  if (!isDbOnline()) return undefined;

  const orgId = user.organizationId || 'tenant-acme';
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [orgId]);

    let hasCustomerIdCol = true;
    await client.query('SAVEPOINT ensure_customer_id_col');
    try {
      await client.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS customer_id VARCHAR(64)');
      await client.query('RELEASE SAVEPOINT ensure_customer_id_col');
    } catch {
      await client.query('ROLLBACK TO SAVEPOINT ensure_customer_id_col');
      // Check if column already exists even if ALTER TABLE was denied
      const colCheck = await client.query<{ exists: boolean }>(
        `SELECT EXISTS (
           SELECT 1 FROM information_schema.columns
           WHERE table_name = 'users' AND column_name = 'customer_id'
         ) AS exists`
      );
      hasCustomerIdCol = Boolean(colCheck.rows[0]?.exists);
    }

    if (hasCustomerIdCol) {
      const userRow = await client.query<{ customer_id: string | null }>(
        'SELECT customer_id FROM users WHERE id = $1 LIMIT 1',
        [user.id]
      );
      const existingLink = userRow.rows[0]?.customer_id;
      if (existingLink) {
        await client.query('COMMIT');
        user.customerId = existingLink;
        return existingLink;
      }
    }

    const custMatch = await client.query<{ id: string }>(
      `SELECT id FROM customers
       WHERE LOWER(email) = $1 AND COALESCE(tenant_id, organization_id) = $2
       ORDER BY created_at ASC LIMIT 1`,
      [user.email.toLowerCase(), orgId]
    );

    let customerId = custMatch.rows[0]?.id;
    if (!customerId) {
      customerId = `cust-${crypto.randomUUID()}`;
      const accountName = user.name?.trim() || user.email.split('@')[0] || 'Customer Account';
      await client.query(
        `INSERT INTO customers (id, tenant_id, organization_id, name, email, company, status, owner_id)
         VALUES ($1, $2, $2, $3, $4, $5, 'Active', $6)
         ON CONFLICT (id) DO NOTHING`,
        [customerId, orgId, accountName, user.email.toLowerCase(), `${accountName} Account`, user.id]
      );
    }

    if (hasCustomerIdCol) {
      await client.query('UPDATE users SET customer_id = $1 WHERE id = $2', [customerId, user.id]);
    }
    await client.query('COMMIT');
    user.customerId = customerId;
    return customerId;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.warn('[AUTH] Failed to auto-link customer account:', err);
    return undefined;
  } finally {
    client.release();
  }
}

function toSafeUser(user: any) {
  const { passwordHash, password_hash, ...safe } = user;
  const customerId = safe.customerId || safe.customer_id || (safe.email === 'rachel.green@vertextech.com' ? 'cust-acme-1' : undefined);
  return {
    ...safe,
    customerId,
    profilePicture: safe.profilePicture ?? safe.profile_picture ?? undefined,
    organizationId: safe.organizationId || safe.organization_id || 'tenant-acme',
    firstName: safe.firstName || safe.first_name || (safe.name ? safe.name.split(' ')[0] : ''),
    lastName: safe.lastName || safe.last_name || (safe.name ? safe.name.split(' ').slice(1).join(' ') : ''),
  };
}

const loginAttempts = new Map<string, { count: number; resetTime: number }>();

function checkLoginRateLimit(email: string) {
  const key = email.toLowerCase();
  const now = Date.now();
  const attempts = loginAttempts.get(key);

  if (attempts && now < attempts.resetTime) {
    if (attempts.count >= 5) {
      throw { status: 429, message: 'Too many failed login attempts. Please try again in 15 minutes.' };
    }
  } else if (attempts && now >= attempts.resetTime) {
    loginAttempts.delete(key);
  }
}

function recordFailedLoginAttempt(email: string) {
  const key = email.toLowerCase();
  const now = Date.now();
  const attempts = loginAttempts.get(key) || { count: 0, resetTime: now + 15 * 60 * 1000 };
  attempts.count++;
  loginAttempts.set(key, attempts);
}

function clearLoginRateLimit(email: string) {
  loginAttempts.delete(email.toLowerCase());
}

export class AuthService {
  static addUserRecord(user: UserRecord) {
    memoryUsers.push(user);
  }

  /**
   * User & Organization Registration
   */
  static async register(payload: {
    firstName?: string;
    lastName?: string;
    email?: string;
    password?: string;
    companyName?: string;
    domainName?: string;
    establishmentDate?: string;
  }, meta: { ipAddress?: string; userAgent?: string; requestId?: string } = {}) {
    const firstName = (payload.firstName || '').trim();
    const lastName = (payload.lastName || '').trim();
    const email = (payload.email || '').trim().toLowerCase();
    const password = payload.password || '';
    const companyName = (payload.companyName || `${firstName}'s Organization`).trim();
    const domainName = (payload.domainName || email.split('@')[1] || 'custom.org').trim().toLowerCase();

    if (!email || !password || !firstName || !lastName) {
      throw { status: 400, message: 'First name, last name, email, and password are required.' };
    }

    if (password.length < 8) {
      throw { status: 400, message: 'Password must be at least 8 characters long.' };
    }

    // Check if user already exists in PostgreSQL
    if (isDbOnline()) {
      try {
        const check = await pool.query('SELECT id FROM users WHERE LOWER(email) = $1', [email]);
        if (check.rows.length > 0) {
          throw { status: 409, message: 'An account with this email address already exists.' };
        }
      } catch (err: any) {
        if (err.status) throw err;
      }
    } else {
      if (memoryUsers.some(u => u.email.toLowerCase() === email)) {
        throw { status: 409, message: 'An account with this email address already exists.' };
      }
    }

    const orgId = `org-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
    const userId = `u-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
    const hashedPassword = hashPassword(password);
    const fullName = `${firstName} ${lastName}`.trim();
    const nowIso = new Date().toISOString();

    const newUser: UserRecord = {
      id: userId,
      organizationId: orgId,
      name: fullName,
      firstName,
      lastName,
      email,
      passwordHash: hashedPassword,
      role: 'Organization Admin',
      department: 'Executive Governance',
      region: 'North America',
      status: 'Active',
      createdAt: nowIso,
      lastLoginAt: nowIso,
    };

    if (isDbOnline()) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query(
          `INSERT INTO organizations (id, name, domain, plan, tier, status)
           VALUES ($1, $2, $3, 'Enterprise Trial', 'ENTERPRISE', 'ACTIVE')
           ON CONFLICT (id) DO NOTHING`,
          [orgId, companyName, domainName]
        );
        await client.query(
          `INSERT INTO tenants (id, organization_id, domain)
           VALUES ($1, $2, $3)
           ON CONFLICT (id) DO NOTHING`,
          [orgId, orgId, domainName]
        );
        await client.query(
          `INSERT INTO users (id, organization_id, tenant_id, name, first_name, last_name, email, password_hash, role, department, region, status)
           VALUES ($1, $2, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [userId, orgId, fullName, firstName, lastName, email, hashedPassword, newUser.role, newUser.department, newUser.region, newUser.status]
        );
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        console.error('[AUTH REGISTER] DB insertion failed:', err);
        throw { status: 500, message: 'Failed to create organization account in database.' };
      } finally {
        client.release();
      }
    }

    memoryUsers.push(newUser);

    const token = generateToken({
      sub: userId,
      email,
      role: newUser.role,
      tenantId: orgId,
    });

    try {
      await PlatformService.logAuditEvent({
        actorId: userId,
        actorName: fullName,
        actorRole: newUser.role,
        organizationId: orgId,
        action: 'USER_REGISTERED',
        resource: 'User',
        resourceId: userId,
        result: 'SUCCESS',
        ipAddress: meta.ipAddress || '127.0.0.1',
        details: `Registered new organization "${companyName}" and admin user "${email}"`,
      });
    } catch (_) {}

    return {
      success: true,
      message: 'Registration successful.',
      token,
      user: toSafeUser(newUser),
    };
  }

  /**
   * Password Authentication Login
   */
  static async login(
    payload: { email?: string; phone?: string; identifier?: string; password?: string },
    meta: { ipAddress?: string; userAgent?: string; requestId?: string } = {}
  ) {
    const rawIdentifier = (payload.identifier || payload.email || payload.phone || '').trim();
    let email = rawIdentifier.toLowerCase();
    const phoneDigits = rawIdentifier.replace(/[^\d]/g, '');
    const password = payload.password || '';
    const ipAddress = meta.ipAddress || '127.0.0.1';
    const requestId = meta.requestId || `req-${Date.now()}`;

    if (!email || !password) {
      throw { status: 400, message: 'Email or mobile number and password are required.' };
    }

    // Support common role and demo username aliases
    const emailAliases: Record<string, string> = {
      'admin': 'diana.vance@arsp.internal',
      'admin@arsp.com': 'diana.vance@arsp.internal',
      'admin@arspcrm.com': 'diana.vance@arsp.internal',
      'platform.admin@arspcrm.com': 'diana.vance@arsp.internal',
      'superadmin@arsp.com': 'diana.vance@arsp.internal',
      'superadmin': 'diana.vance@arsp.internal',
      'admin@acme.com': 'arthur.p@acme.com',
      'org.admin@acme.com': 'arthur.p@acme.com',
      'agencyadmin@acme.com': 'arthur.p@acme.com',
      'agencyadmin': 'arthur.p@acme.com',
      'sales.exec@acme.com': 'sales.exec@acme.com',
      'agent@acme.com': 'sales.exec@acme.com',
      'agent': 'sales.exec@acme.com',
      'teamlead@acme.com': 'team.lead@acme.com',
      'teamlead': 'team.lead@acme.com',
      'salesmanager@acme.com': 'sales.mgr@acme.com',
    };

    if (emailAliases[email]) {
      email = emailAliases[email];
    }

    checkLoginRateLimit(email);

    let user: UserRecord | null = null;
    if (isDbOnline()) {
      try {
        const usePhoneLookup = phoneDigits.length >= 7 && !rawIdentifier.includes('@');
        const res = usePhoneLookup
          ? await pool.query(
              `SELECT * FROM users WHERE LOWER(email) = $1 OR regexp_replace(COALESCE(phone, ''), '[^0-9]', '', 'g') = $2`,
              [email, phoneDigits]
            )
          : await pool.query('SELECT * FROM users WHERE LOWER(email) = $1', [email]);
        if (res.rows.length > 0) {
          const row = res.rows[0];
          user = {
            id: row.id,
            organizationId: row.organization_id || row.tenant_id || 'tenant-acme',
            name: row.name,
            firstName: row.first_name || (row.name ? row.name.split(' ')[0] : ''),
            lastName: row.last_name || (row.name ? row.name.split(' ').slice(1).join(' ') : ''),
            email: row.email,
            phone: row.phone || undefined,
            passwordHash: row.password_hash,
            role: row.role,
            department: row.department,
            region: row.region,
            customerId: row.customer_id || undefined,
            status: row.status || 'Active',
            createdAt: row.created_at,
            lastLoginAt: row.last_login_at,
            profilePicture: row.profile_picture,
          };
        }
      } catch (err) {
        console.warn('[AUTH] Error fetching user from DB:', err);
      }
    }

    if (!user) {
      user =
        memoryUsers.find(
          (u) =>
            u.email.toLowerCase() === email ||
            (phoneDigits.length >= 7 && (u.phone || '').replace(/[^\d]/g, '') === phoneDigits)
        ) || null;
    }

    if (!user) {
      recordFailedLoginAttempt(email);
      throw { status: 401, message: 'Invalid email or password.' };
    }

    let isValid = verifyPassword(password, user.passwordHash || '');
    if (!isValid) {
      recordFailedLoginAttempt(email);
      throw { status: 401, message: 'Invalid email or password.' };
    }

    clearLoginRateLimit(email);

    if (user.status !== 'Active') {
      throw { status: 403, message: 'Account is inactive. Please contact your organization administrator.' };
    }

    const shouldRequireEmailOtp = process.env.EMAIL_OTP_2FA === 'true';
    if (!shouldRequireEmailOtp) {
      return this.issueAuthenticatedSession(user, {
        ipAddress,
        requestId,
        methodLabel: 'Password Auth',
      });
    }

    const otpChallenge = await EmailOtpService.issueLoginChallenge(
      {
        id: user.id,
        organizationId: user.organizationId,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      'LOGIN_2FA',
      { ipAddress, userAgent: meta.userAgent }
    );

    return {
      success: true,
      requiresOtp: true,
      message: 'Verification code sent to your registered email address.',
      challengeId: otpChallenge.challengeId,
      expiresInSeconds: otpChallenge.expiresInSeconds,
      resendCooldownSeconds: otpChallenge.resendCooldownSeconds,
      maskedEmail: otpChallenge.maskedEmail,
      requestId,
    };
  }

  /**
   * Issues a full JWT session after 2FA OTP verification succeeds.
   */
  private static async issueAuthenticatedSession(
    user: UserRecord,
    meta: { ipAddress?: string; requestId?: string; methodLabel?: string } = {}
  ) {
    const ipAddress = meta.ipAddress || '127.0.0.1';
    const requestId = meta.requestId || `req-${Date.now()}`;
    const nowIso = new Date().toISOString();
    user.lastLoginAt = nowIso;

    if (isDbOnline()) {
      try {
        await pool.query('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);
      } catch (_) {}
    }

    const resolvedCustomerId = await resolveOrLinkCustomerAccount(user);
    const token = generateToken({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tenantId: user.organizationId,
      customerId: resolvedCustomerId,
    });

    if (isDbOnline()) {
      try {
        const sessId = `sess-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;
        const tHash = hashToken(token);
        await pool.query(
          `INSERT INTO sessions (id, user_id, organization_id, token_hash, expires_at, is_revoked)
           VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP + INTERVAL '7 days', FALSE)`,
          [sessId, user.id, user.organizationId, tHash]
        );
        await enforceConcurrentSessionLimit(user.id, 5);
      } catch (_) {}
    }

    try {
      await PlatformService.logAuditEvent({
        actorId: user.id,
        actorName: user.name,
        actorRole: user.role,
        organizationId: user.organizationId,
        action: 'USER_LOGIN',
        resource: 'UserSession',
        resourceId: user.id,
        result: 'SUCCESS',
        ipAddress,
        details: `User ${user.email} successfully logged in (${meta.methodLabel || '2FA Email OTP'}) from IP ${ipAddress}`,
      });
    } catch (_) {}

    return {
      success: true,
      message: 'Login successful.',
      token,
      user: toSafeUser(user),
      clientIp: ipAddress,
      loginTime: nowIso,
      requestId,
    };
  }

  /**
   * Step 2 of 2FA Login: Verify 6-digit Email OTP and issue authenticated session.
   */
  static async verifyLoginOtp(
    payload: { challengeId?: string; otp?: string },
    meta: { ipAddress?: string; userAgent?: string; requestId?: string } = {}
  ) {
    const verified = await EmailOtpService.verifyChallenge(
      payload.challengeId || '',
      payload.otp || '',
      'LOGIN_2FA'
    );

    const res = await pool.query('SELECT * FROM users WHERE id = $1', [verified.userId]);
    if (res.rows.length === 0) {
      throw { status: 404, message: 'User account not found.' };
    }

    const row = res.rows[0];
    if ((row.status || 'Active') !== 'Active') {
      throw { status: 403, message: 'Account is inactive. Please contact your organization administrator.' };
    }

    const user: UserRecord = {
      id: row.id,
      organizationId: row.organization_id || row.tenant_id || 'tenant-acme',
      name: row.name,
      firstName: row.first_name || (row.name ? row.name.split(' ')[0] : ''),
      lastName: row.last_name || (row.name ? row.name.split(' ').slice(1).join(' ') : ''),
      email: row.email,
      passwordHash: row.password_hash,
      role: row.role,
      department: row.department,
      region: row.region,
      status: row.status || 'Active',
      createdAt: row.created_at,
      lastLoginAt: row.last_login_at,
      profilePicture: row.profile_picture,
    };

    return this.issueAuthenticatedSession(user, {
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
      methodLabel: '2FA Email OTP',
    });
  }

  /**
   * Resend 6-digit Email OTP challenge after cooldown check.
   */
  static async resendLoginOtp(
    payload: { challengeId?: string },
    meta: { ipAddress?: string; userAgent?: string; requestId?: string } = {}
  ) {
    const otpChallenge = await EmailOtpService.resendChallenge(payload.challengeId || '', {
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return {
      success: true,
      requiresOtp: true,
      message: 'A new verification code has been sent to your registered email address.',
      challengeId: otpChallenge.challengeId,
      expiresInSeconds: otpChallenge.expiresInSeconds,
      resendCooldownSeconds: otpChallenge.resendCooldownSeconds,
      maskedEmail: otpChallenge.maskedEmail,
      requestId: meta.requestId,
    };
  }

  /**
   * Request Password Reset Link
   */
  static async forgotPassword(
    payload: { email?: string },
    meta: { ipAddress?: string; requestId?: string } = {}
  ) {
    const email = (payload.email || '').trim().toLowerCase();
    if (!email) {
      throw { status: 400, message: 'Email address is required.' };
    }

    let user: UserRecord | null = null;
    if (isDbOnline()) {
      try {
        const res = await pool.query('SELECT * FROM users WHERE LOWER(email) = $1', [email]);
        if (res.rows.length > 0) user = res.rows[0];
      } catch (_) {}
    }
    const isDemoEnabled = process.env.NODE_ENV !== 'production' && process.env.ENABLE_DEMO_AUTH === 'true';
    if (!user && isDemoEnabled) {
      user = memoryUsers.find(u => u.email.toLowerCase() === email) || null;
    }

    // Security practice: Always return generic success to prevent email enumeration
    if (!user) {
      return {
        success: true,
        message: 'If an account matches that email address, instructions to reset your password have been sent.',
      };
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(resetToken);
    const resetId = `pwreset-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;

    if (isDbOnline()) {
      try {
        await pool.query(
          `INSERT INTO password_resets (id, user_id, email, token_hash, expires_at, is_used)
           VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP + INTERVAL '1 hour', FALSE)`,
          [resetId, user.id, user.email, tokenHash]
        );
      } catch (err) {
        console.error('[FORGOT PASSWORD] Failed to save reset token to DB:', err);
      }
    }

    console.log(`[AUTH] Password reset requested for user ID: ${user.id}`);

    try {
      await PlatformService.logAuditEvent({
        actorId: user.id,
        actorName: user.name,
        actorRole: user.role,
        organizationId: user.organizationId,
        action: 'PASSWORD_RESET_REQUESTED',
        resource: 'PasswordReset',
        resourceId: resetId,
        result: 'SUCCESS',
        ipAddress: meta.ipAddress || '127.0.0.1',
        details: `Password reset requested for user ID: ${user.id}`,
      });
    } catch (_) {}

    const isProduction = process.env.NODE_ENV === 'production';
    // Security Guardrail (M-03): Never return password-reset tokens in production client responses.
    // In production, reset instructions and tokens are strictly dispatched out-of-band via secure email.
    const allowTokenInResponse = !isProduction && (process.env.NODE_ENV === 'test' || process.env.RETURN_DEV_RESET_TOKEN === 'true');

    return {
      success: true,
      message: 'If an account matches that email address, instructions to reset your password have been sent.',
      ...(allowTokenInResponse ? { resetToken } : {}),
    };
  }

  /**
   * Reset Password Using Token
   */
  static async resetPassword(
    payload: { token?: string; newPassword?: string },
    meta: { ipAddress?: string; requestId?: string } = {}
  ) {
    const token = (payload.token || '').trim();
    const newPassword = payload.newPassword || '';

    if (!token || !newPassword) {
      throw { status: 400, message: 'Reset token and new password are required.' };
    }

    if (newPassword.length < 8) {
      throw { status: 400, message: 'Password must be at least 8 characters long.' };
    }

    const tokenHash = hashToken(token);
    let resetRecord: any = null;

    if (isDbOnline()) {
      try {
        const res = await pool.query(
          `SELECT * FROM password_resets 
           WHERE token_hash = $1 AND is_used = FALSE AND expires_at > CURRENT_TIMESTAMP`,
          [tokenHash]
        );
        if (res.rows.length > 0) {
          resetRecord = res.rows[0];
        }
      } catch (err) {
        console.error('[RESET PASSWORD] Query failed:', err);
      }
    }

    if (!resetRecord) {
      throw { status: 400, message: 'Invalid or expired password reset link. Please request a new one.' };
    }

    const newHash = hashPassword(newPassword);

    if (isDbOnline()) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [
          newHash,
          resetRecord.user_id,
        ]);
        await client.query('UPDATE password_resets SET is_used = TRUE WHERE id = $1', [resetRecord.id]);
        // Invalidate prior active sessions
        await client.query('UPDATE sessions SET is_revoked = TRUE WHERE user_id = $1', [resetRecord.user_id]);
        await client.query('COMMIT');
        await revokeAllUserSessions(resetRecord.user_id);
      } catch (err) {
        await client.query('ROLLBACK');
        throw { status: 500, message: 'Failed to update password in database.' };
      } finally {
        client.release();
      }
    }

    // Also update in-memory user
    const memUser = memoryUsers.find(u => u.id === resetRecord.user_id || u.email === resetRecord.email);
    if (memUser) {
      memUser.passwordHash = newHash;
    }

    try {
      await PlatformService.logAuditEvent({
        actorId: resetRecord.user_id,
        actorName: resetRecord.email,
        actorRole: 'User',
        organizationId: 'tenant-acme',
        action: 'PASSWORD_RESET_COMPLETED',
        resource: 'User',
        resourceId: resetRecord.user_id,
        result: 'SUCCESS',
        ipAddress: meta.ipAddress || '127.0.0.1',
        details: `User ${resetRecord.email} successfully reset their password`,
      });
    } catch (_) {}

    return {
      success: true,
      message: 'Password has been successfully reset. You may now log in with your new credentials.',
    };
  }

  /**
   * Change Password (Authenticated User)
   */
  static async changePassword(
    userId: string,
    payload: { currentPassword?: string; newPassword?: string }
  ) {
    const currentPassword = payload.currentPassword || '';
    const newPassword = payload.newPassword || '';

    if (!currentPassword || !newPassword) {
      throw { status: 400, message: 'Current password and new password are required.' };
    }

    if (newPassword.length < 8) {
      throw { status: 400, message: 'New password must be at least 8 characters long.' };
    }

    let user: UserRecord | null = null;
    if (isDbOnline()) {
      try {
        const res = await pool.query('SELECT * FROM users WHERE id = $1', [userId]);
        if (res.rows.length > 0) user = res.rows[0];
      } catch (_) {}
    }
    if (!user) {
      user = memoryUsers.find(u => u.id === userId) || null;
    }

    if (!user) {
      throw { status: 404, message: 'User not found.' };
    }

    const isValid = verifyPassword(currentPassword, user.passwordHash || (user as any).password_hash || '');
    if (!isValid) {
      throw { status: 400, message: 'Current password does not match.' };
    }

    const newHash = hashPassword(newPassword);
    if (isDbOnline()) {
      try {
        await pool.query('UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [
          newHash,
          userId,
        ]);
      } catch (err) {
        throw { status: 500, message: 'Database error updating password.' };
      }
    }

    if (user) {
      user.passwordHash = newHash;
    }

    return {
      success: true,
      message: 'Password updated successfully.',
    };
  }

  /**
   * Invalidate Active Session (Logout)
   */
  static async logout(token: string, userId?: string, organizationId?: string) {
    if (token) {
      await revokeToken(token, userId, organizationId);
    }
    return { success: true, message: 'Logged out successfully.' };
  }

  /**
   * Update Profile (Persisted to PostgreSQL)
   */
  static async updateProfile(userId: string, payload: any) {
    let updatedDbUser: any = null;

    if (isDbOnline()) {
      try {
        const setClauses: string[] = [];
        const values: any[] = [];
        let index = 1;

        if (payload.firstName !== undefined) {
          setClauses.push(`first_name = $${index++}`);
          values.push(payload.firstName);
        }
        if (payload.lastName !== undefined) {
          setClauses.push(`last_name = $${index++}`);
          values.push(payload.lastName);
        }
        if (payload.email !== undefined) {
          setClauses.push(`email = $${index++}`);
          values.push(payload.email);
        }
        if (payload.phone !== undefined) {
          setClauses.push(`phone = $${index++}`);
          values.push(String(payload.phone || '').trim());
        }
        if (payload.profilePicture !== undefined) {
          setClauses.push(`profile_picture = $${index++}`);
          values.push(payload.profilePicture);
        }
        if (payload.firstName !== undefined || payload.lastName !== undefined) {
          const fn = payload.firstName || '';
          const ln = payload.lastName || '';
          setClauses.push(`name = $${index++}`);
          values.push(`${fn} ${ln}`.trim());
        }

        if (setClauses.length > 0) {
          values.push(userId);
          const updateQuery = `UPDATE users SET ${setClauses.join(', ')} WHERE id = $${index} RETURNING *`;
          const res = await pool.query(updateQuery, values);
          if (res.rows.length > 0) {
            updatedDbUser = res.rows[0];
          }
        }
      } catch (err: any) {
        console.error('[AUTH] Error updating profile in DB:', err);
        throw { status: 500, code: 'PROFILE_UPDATE_FAILED', message: err?.message || 'Failed to persist profile update.' };
      }
    }

    let user = memoryUsers.find(u => u.id === userId);
    if (user) {
      if (payload.firstName !== undefined) user.firstName = payload.firstName;
      if (payload.lastName !== undefined) user.lastName = payload.lastName;
      if (payload.firstName !== undefined || payload.lastName !== undefined) {
        user.name = `${user.firstName || ''} ${user.lastName || ''}`.trim();
      }
      if (payload.profilePicture !== undefined) user.profilePicture = payload.profilePicture;
      if (payload.email !== undefined) user.email = payload.email;
    }

    if (updatedDbUser) {
      return toSafeUser({
        id: updatedDbUser.id,
        organizationId: updatedDbUser.organization_id,
        name: updatedDbUser.name,
        firstName: updatedDbUser.first_name,
        lastName: updatedDbUser.last_name,
        email: updatedDbUser.email,
        role: updatedDbUser.role,
        department: updatedDbUser.department,
        region: updatedDbUser.region,
        status: updatedDbUser.status,
        customerId: updatedDbUser.customer_id || undefined,
        profilePicture: updatedDbUser.profile_picture,
      });
    }

    if (!user) {
      throw { status: 404, message: 'User account not found.' };
    }

    return toSafeUser(user);
  }

  /**
   * Get Current Authenticated User (Session Verification)
   */
  static async getCurrentUser(token: string) {
    if (!token) {
      throw { status: 401, message: 'Authentication token required.' };
    }

    // Check if token has been explicitly revoked
    const revoked = await isTokenRevoked(token);
    if (revoked) {
      throw { status: 401, message: 'Your session has been terminated or logged out. Please sign in again.' };
    }

    let payload = verifyToken(token);

    // Development/demo mode fallback with explicit individual demo tokens
    const isDemoAllowed = process.env.ENABLE_DEMO_AUTH === 'true' && process.env.NODE_ENV !== 'production';
    if (!payload && isDemoAllowed && (token.startsWith('demo-') || token.startsWith('offline-'))) {
      let demoEmail = 'liam.c@acme.com';
      if (token.includes('platform')) {
        demoEmail = 'diana.vance@arsp.internal';
      } else if (token.includes('org-lokesh') || token.includes('lokesh')) {
        demoEmail = 'lokeshashapu@gmail.com';
      } else if (token.includes('org') || token.includes('admin')) {
        demoEmail = 'arthur.p@acme.com';
      } else if (token.includes('regional')) {
        demoEmail = 'regional.mgr@acme.com';
      } else if (token.includes('dept')) {
        demoEmail = 'dept.head@acme.com';
      } else if (token.includes('sales-mgr') || token.includes('sales-token')) {
        demoEmail = 'sales.mgr@acme.com';
      } else if (token.includes('team')) {
        demoEmail = 'sarah.j@acme.com';
      } else if (token.includes('customer')) {
        demoEmail = 'rachel.green@vertextech.com';
      } else if (token.includes('bde')) {
        demoEmail = 'nisha.p@acme.com';
      } else if (token.includes('alex')) {
        demoEmail = 'alex.v@acme.com';
      } else if (token.includes('sales-exec') || token === 'demo-token') {
        demoEmail = 'liam.c@acme.com';
      }

      payload = { email: demoEmail, isDemo: true };
    }

    if (!payload || !payload.email) {
      throw { status: 401, message: 'Invalid or expired session. Please sign in again.' };
    }

    let user: UserRecord | null = null;
    if (isDbOnline()) {
      try {
        const res = await pool.query('SELECT * FROM users WHERE LOWER(email) = $1', [payload.email.toLowerCase()]);
        if (res.rows.length > 0) {
          const row = res.rows[0];
          user = {
            id: row.id,
            organizationId: row.organization_id || row.tenant_id || 'tenant-acme',
            name: row.name,
            firstName: row.first_name || (row.name ? row.name.split(' ')[0] : ''),
            lastName: row.last_name || (row.name ? row.name.split(' ').slice(1).join(' ') : ''),
            email: row.email,
            role: row.role,
            department: row.department,
            region: row.region,
            customerId: row.customer_id || undefined,
            status: row.status || 'Active',
            createdAt: row.created_at,
            lastLoginAt: row.last_login_at,
            profilePicture: row.profile_picture,
          };
        }
      } catch (_) {}
    }

    if (!user) {
      user = memoryUsers.find(u => u.email.toLowerCase() === payload.email.toLowerCase()) || null;
    }

    if (!user) {
      throw { status: 404, message: 'User account not found.' };
    }

    await resolveOrLinkCustomerAccount(user);

    return {
      success: true,
      user: toSafeUser(user),
    };
  }

  /**
   * OAuth Social Login (Google & Microsoft Identity Integration with Token Verification)
   */
  static async oauthLogin(
    provider: 'google' | 'microsoft',
    payload: { email?: string; name?: string; idToken?: string; accessToken?: string },
    meta: { ipAddress?: string; userAgent?: string; requestId?: string } = {}
  ) {
    let email = '';
    const ipAddress = meta.ipAddress || '127.0.0.1';
    const requestId = meta.requestId || `req-${Date.now()}`;

    // Cryptographic / Provider Server-Side Verification
    if (provider === 'google') {
      if (payload.idToken && typeof payload.idToken === 'string' && payload.idToken.trim()) {
        try {
          const googleVerifyUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(payload.idToken.trim())}`;
          const response = await fetch(googleVerifyUrl);
          if (response.ok) {
            const googleData: any = await response.json();
            if (googleData.email) {
              if (googleData.email_verified === false || googleData.email_verified === 'false') {
                throw { status: 401, message: 'Google account email address is not verified.' };
              }
              const configuredGoogleClientId = process.env.GOOGLE_CLIENT_ID;
              if (configuredGoogleClientId && !configuredGoogleClientId.includes('your-google-client-id') && googleData.aud !== configuredGoogleClientId) {
                throw { status: 401, message: 'Google token audience does not match configured client ID.' };
              }
              if (googleData.exp && Number(googleData.exp) * 1000 < Date.now()) {
                throw { status: 401, message: 'Google identity token has expired.' };
              }
              email = googleData.email.toLowerCase();
              if (!payload.name && googleData.name) payload.name = googleData.name;
            } else {
              throw { status: 401, message: 'Google token does not contain an email address.' };
            }
          } else {
            throw { status: 401, message: 'Invalid Google identity token.' };
          }
        } catch (err: any) {
          if (err.status) throw err;
          throw { status: 401, message: 'Google OAuth verification failed.' };
        }
      } else if (payload.accessToken && typeof payload.accessToken === 'string' && payload.accessToken.trim()) {
        try {
          const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${payload.accessToken.trim()}` },
          });
          if (response.ok) {
            const googleData: any = await response.json();
            if (googleData.email) {
              email = googleData.email.toLowerCase();
              if (!payload.name && googleData.name) payload.name = googleData.name;
            } else {
              throw { status: 401, message: 'Google userinfo does not contain an email address.' };
            }
          } else {
            throw { status: 401, message: 'Invalid Google access token.' };
          }
        } catch (err: any) {
          if (err.status) throw err;
          throw { status: 401, message: 'Google access token verification failed.' };
        }
      } else if (
        process.env.NODE_ENV !== 'production' &&
        process.env.ENABLE_DEMO_AUTH === 'true' &&
        payload.email && typeof payload.email === 'string' && payload.email.includes('@')
      ) {
        // Safe development / demo fallback when testing locally without configured live Google Cloud credentials
        email = payload.email.trim().toLowerCase();
      } else {
        throw { status: 401, message: 'Google authentication failed: idToken or accessToken is required.' };
      }
    } else if (provider === 'microsoft') {
      const token = payload.accessToken || payload.idToken;
      if (token && typeof token === 'string' && token.trim()) {
        try {
          const msGraphUrl = 'https://graph.microsoft.com/v1.0/me';
          const response = await fetch(msGraphUrl, {
            headers: { Authorization: `Bearer ${token.trim()}` },
          });
          if (response.ok) {
            const msData: any = await response.json();
            if (msData.mail || msData.userPrincipalName) {
              email = (msData.mail || msData.userPrincipalName).toLowerCase();
            } else {
              throw { status: 401, message: 'Microsoft token does not contain an email address.' };
            }
          } else {
            throw { status: 401, message: 'Invalid Microsoft access token.' };
          }
        } catch (err: any) {
          if (err.status) throw err;
          throw { status: 401, message: 'Microsoft OAuth verification failed.' };
        }
      } else if (
        process.env.NODE_ENV !== 'production' &&
        process.env.ENABLE_DEMO_AUTH === 'true' &&
        payload.email && typeof payload.email === 'string' && payload.email.includes('@')
      ) {
        // Safe development / demo fallback when testing locally without configured live Microsoft Azure credentials
        email = payload.email.trim().toLowerCase();
      } else {
        throw { status: 401, message: 'Microsoft authentication failed: accessToken or email is required.' };
      }
    } else {
      throw { status: 400, message: `Unsupported OAuth provider: ${provider}` };
    }

    if (!email) {
      throw { status: 401, message: 'OAuth authentication failed: Missing verified email address.' };
    }

    let user: UserRecord | null = null;
    if (isDbOnline()) {
      try {
        const res = await pool.query('SELECT * FROM users WHERE LOWER(email) = $1', [email]);
        if (res.rows.length > 0) {
          const row = res.rows[0];
          user = {
            id: row.id,
            organizationId: row.organization_id || row.tenant_id || 'tenant-acme',
            name: row.name,
            firstName: row.first_name || (row.name ? row.name.split(' ')[0] : ''),
            lastName: row.last_name || (row.name ? row.name.split(' ').slice(1).join(' ') : ''),
            email: row.email,
            role: row.role,
            department: row.department,
            region: row.region,
            customerId: row.customer_id || undefined,
            status: row.status || 'Active',
            createdAt: row.created_at,
            lastLoginAt: row.last_login_at,
            profilePicture: row.profile_picture,
          };
        }
      } catch (_) {}
    }

    if (!user) {
      user = memoryUsers.find(u => u.email.toLowerCase() === email) || null;
    }

    if (!user) {
      // Security enforcement: Block any OAuth user without a pre-registered account in the CRM application
      try {
        await PlatformService.logAuditEvent({
          actorId: 'anonymous',
          actorName: payload.name || email,
          actorRole: 'Anonymous',
          organizationId: 'tenant-acme',
          action: 'USER_LOGIN_BLOCKED',
          resource: 'UserSession',
          resourceId: email,
          result: 'FAILURE',
          ipAddress,
          details: `Blocked OAuth login attempt: No registered CRM account found for ${email}. Access is strictly denied.`,
        });
      } catch (_) {}

      throw {
        status: 403,
        code: 'ACCOUNT_NOT_FOUND',
        accountExists: false,
        email,
        message: `Access Blocked: No CRM account found for ${email}. Access is restricted to registered members. Please contact your administrator or register an account.`,
      };
    }

    if (user.status !== 'Active') {
      throw { status: 403, message: 'Your account is currently inactive. Contact your organization administrator.' };
    }

    const nowIso = new Date().toISOString();
    user.lastLoginAt = nowIso;
    if (isDbOnline()) {
      try {
        await pool.query('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);
      } catch (_) {}
    }

    const resolvedCustomerId = await resolveOrLinkCustomerAccount(user);
    const token = generateToken({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tenantId: user.organizationId,
      customerId: resolvedCustomerId,
    });

    // Store active session token hash in DB and enforce concurrent session limit
    if (isDbOnline()) {
      try {
        const sessId = `sess-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;
        const tHash = hashToken(token);
        await pool.query(
          `INSERT INTO sessions (id, user_id, organization_id, token_hash, expires_at, is_revoked)
           VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP + INTERVAL '7 days', FALSE)`,
          [sessId, user.id, user.organizationId, tHash]
        );
        await enforceConcurrentSessionLimit(user.id, 5);
      } catch (_) {}
    }

    try {
      await PlatformService.logAuditEvent({
        actorId: user.id,
        actorName: user.name,
        actorRole: user.role,
        organizationId: user.organizationId,
        action: `OAUTH_LOGIN_SUCCESS_${provider.toUpperCase()}`,
        resource: 'UserSession',
        resourceId: user.id,
        result: 'SUCCESS',
        ipAddress,
        details: `Authenticated user ${user.email} via ${provider} OAuth from IP ${ipAddress}`,
      });
    } catch (_) {}

    return {
      success: true,
      accountExists: true,
      message: `Successfully authenticated via ${provider}.`,
      token,
      user: toSafeUser(user),
      provider,
      clientIp: ipAddress,
      loginTime: nowIso,
      requestId,
    };
  }
}
