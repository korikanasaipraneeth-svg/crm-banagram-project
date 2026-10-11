const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'backend', 'src', 'auth', 'authService.ts');
let content = fs.readFileSync(file, 'utf8');

const brokenPartStart = content.indexOf('export async function initAuthSchema() {');
const brokenPartEnd = content.indexOf('let user: UserRecord | null = null;');

if (brokenPartStart === -1 || brokenPartEnd === -1) {
    console.log("Could not find the bounds for repair in authService.ts");
    process.exit(1);
}

const secureReplacement = `
export async function initAuthSchema() {
  if (schemaInitialized || !isDbOnline()) return;
  try {
    await pool.query(\`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(255) PRIMARY KEY,
        organization_id VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        first_name VARCHAR(255),
        last_name VARCHAR(255),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255),
        role VARCHAR(100) NOT NULL,
        department VARCHAR(100),
        region VARCHAR(100),
        status VARCHAR(50) DEFAULT 'Active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_login_at TIMESTAMP,
        profile_picture TEXT
      );
    \`);
    schemaInitialized = true;
  } catch (err) {
    console.error('[AUTH SCHEMA] Failed to initialize:', err);
  }
}

function toSafeUser(user: UserRecord) {
  const { passwordHash, ...safe } = user;
  return safe;
}

const loginAttempts = new Map<string, { count: number, resetTime: number }>();

function checkLoginRateLimit(email: string) {
  const key = email.toLowerCase();
  const now = Date.now();
  const attempts = loginAttempts.get(key);
  
  if (attempts && now < attempts.resetTime) {
    if (attempts.count >= 5) {
      throw { status: 429, message: 'Too many failed login attempts. Please try again later.' };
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
  static async register(payload: any) {
    // Simple mock register for now
    throw { status: 403, message: 'Registration disabled in this environment.' };
  }

  static async login(payload: { email?: string, password?: string }, meta: { ipAddress?: string, requestId?: string } = {}) {
    const email = (payload.email || '').trim().toLowerCase();
    const password = payload.password || '';
    const ipAddress = meta.ipAddress || '127.0.0.1';
    const requestId = meta.requestId || \`req-\${Date.now()}\`;

    if (!email || !password) {
      throw { status: 400, message: 'Email and password are required.' };
    }

    checkLoginRateLimit(email);

    let user: UserRecord | null = null;
    try {
      const res = await pool.query('SELECT * FROM users WHERE LOWER(email) = $1', [email]);
      if (res.rows.length > 0) {
        const row = res.rows[0];
        user = {
          id: row.id,
          organizationId: row.organization_id,
          name: row.name,
          firstName: row.first_name,
          lastName: row.last_name,
          email: row.email,
          passwordHash: row.password_hash,
          role: row.role,
          department: row.department,
          region: row.region,
          status: row.status,
          createdAt: row.created_at,
          lastLoginAt: row.last_login_at,
          profilePicture: row.profile_picture
        };
      }
    } catch (_) {}

    if (!user) {
      user = memoryUsers.find(u => u.email.toLowerCase() === email) || null;
    }

    if (!user) {
      recordFailedLoginAttempt(email);
      throw { status: 401, message: 'Invalid email or password.' };
    }

    const isValid = verifyPassword(password, user.passwordHash || '');
    if (!isValid) {
      recordFailedLoginAttempt(email);
      throw { status: 401, message: 'Invalid email or password.' };
    }

    clearLoginRateLimit(email);

    if (user.status !== 'Active') {
      throw { status: 403, message: 'Account inactive.' };
    }

    const nowIso = new Date().toISOString();
    user.lastLoginAt = nowIso;

    try {
      await pool.query('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);
    } catch (_) {}

    const token = generateToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.organizationId,
    });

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

  static async getCurrentUser(token: string) {
    let payload = verifyToken(token);
    if (!payload || !payload.email) {
      throw { status: 401, message: 'Invalid or expired session. Please sign in again.' };
    }

    let user: UserRecord | null = null;
`;

const newContent = content.substring(0, brokenPartStart) + secureReplacement + content.substring(brokenPartEnd + 'let user: UserRecord | null = null;'.length);

fs.writeFileSync(file, newContent, 'utf8');
console.log('authService.ts repaired!');
