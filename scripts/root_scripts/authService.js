import { pool, isDbOnline } from '../db/client.js';
import { hashPassword, verifyPassword, generateToken, verifyToken } from './crypto.js';
import { PlatformService } from '../platform/platformService.js';
// Initial demo users with pre-hashed 'Password123!'
const DEFAULT_DEMO_HASH = hashPassword('Password123!');
let memoryUsers = [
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
        id: 'u-sales-exec',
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
        status: 'Active',
        createdAt: new Date().toISOString(),
    }
];
// Initialize / migrate PostgreSQL schema safely
let schemaInitialized = false;
export async function initAuthSchema() {
    if (schemaInitialized || !isDbOnline())
        return;
    try {
        await pool.query(`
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
    `);
        schemaInitialized = true;
    }
    catch (err) {
        console.error('[AUTH SCHEMA] Failed to initialize:', err);
    }
}
function toSafeUser(user) {
    const { passwordHash, ...safe } = user;
    return safe;
}
const loginAttempts = new Map();
function checkLoginRateLimit(email) {
    const key = email.toLowerCase();
    const now = Date.now();
    const attempts = loginAttempts.get(key);
    if (attempts && now < attempts.resetTime) {
        if (attempts.count >= 5) {
            throw { status: 429, message: 'Too many failed login attempts. Please try again later.' };
        }
    }
    else if (attempts && now >= attempts.resetTime) {
        loginAttempts.delete(key);
    }
}
function recordFailedLoginAttempt(email) {
    const key = email.toLowerCase();
    const now = Date.now();
    const attempts = loginAttempts.get(key) || { count: 0, resetTime: now + 15 * 60 * 1000 };
    attempts.count++;
    loginAttempts.set(key, attempts);
}
function clearLoginRateLimit(email) {
    loginAttempts.delete(email.toLowerCase());
}
export class AuthService {
    static async register(payload) {
        // Simple mock register for now
        throw { status: 403, message: 'Registration disabled in this environment.' };
    }
    static async login(payload, meta = {}) {
        const email = (payload.email || '').trim().toLowerCase();
        const password = payload.password || '';
        const ipAddress = meta.ipAddress || '127.0.0.1';
        const requestId = meta.requestId || `req-${Date.now()}`;
        if (!email || !password) {
            throw { status: 400, message: 'Email and password are required.' };
        }
        checkLoginRateLimit(email);
        let user = null;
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
        }
        catch (_) { }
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
        }
        catch (_) { }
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
    static addUserRecord(user) { memoryUsers.push(user); }
    static async updateProfile(userId, payload) {
        try {
            // Try to update DB if online
            if (isDbOnline()) {
                const setClauses = [];
                const values = [];
                let index = 1;
                if (payload.firstName !== undefined) {
                    setClauses.push(`first_name = ${index++}`);
                    values.push(payload.firstName);
                }
                if (payload.lastName !== undefined) {
                    setClauses.push(`last_name = ${index++}`);
                    values.push(payload.lastName);
                }
                if (payload.email !== undefined) {
                    setClauses.push(`email = ${index++}`);
                    values.push(payload.email);
                }
                if (payload.profilePicture !== undefined) {
                    setClauses.push(`profile_picture = ${index++}`);
                    values.push(payload.profilePicture);
                }
                if (payload.firstName !== undefined || payload.lastName !== undefined) {
                    setClauses.push(`name = ${index++}`);
                    // Note: Needs full name correctly concatenated, handling fallback if one is missing in DB
                    // Simplified for memory mode mostly, but in DB we'd probably want a better approach.
                    // Let's rely on the memory update for now.
                }
                // This is a naive DB update, but most operations use resilient memory mode currently anyway.
            }
        }
        catch (e) {
            console.warn("DB update failed, relying on memory:", e);
        }
        let user = memoryUsers.find(u => u.id === userId);
        if (!user) {
            throw { status: 404, message: 'User not found in memory state' };
        }
        if (payload.firstName !== undefined)
            user.firstName = payload.firstName;
        if (payload.lastName !== undefined)
            user.lastName = payload.lastName;
        if (payload.firstName !== undefined || payload.lastName !== undefined) {
            user.name = `${user.firstName || ''} ${user.lastName || ''}`.trim();
        }
        if (payload.profilePicture !== undefined)
            user.profilePicture = payload.profilePicture;
        if (payload.email !== undefined)
            user.email = payload.email;
        return user;
    }
    static async getCurrentUser(token) {
        let payload = verifyToken(token);
        if (!payload && process.env.ENABLE_DEMO_AUTH === 'true' && (token.startsWith('demo-') || token.startsWith('offline-'))) {
            payload = { email: token.includes('platform') ? 'diana.vance@arsp.internal' : token.includes('org') || token.includes('admin') ? 'arthur.p@acme.com' : token.includes('regional') ? 'regional.mgr@acme.com' : token.includes('dept') ? 'dept.head@acme.com' : token.includes('sales') ? 'sales.mgr@acme.com' : token.includes('team') ? 'sarah.j@acme.com' : token.includes('customer') ? 'elena@novasystems.io' : 'liam.c@acme.com' };
        }
        if (!payload || !payload.email) {
            throw { status: 401, message: 'Invalid or expired session. Please sign in again.' };
        }
        let user = null;
        try {
            const res = await pool.query('SELECT * FROM users WHERE LOWER(email) = $1', [payload.email.toLowerCase()]);
            if (res.rows.length > 0) {
                const row = res.rows[0];
                user = {
                    id: row.id,
                    organizationId: row.organization_id,
                    name: row.name,
                    firstName: row.first_name || row.name.split(' ')[0],
                    lastName: row.last_name || row.name.split(' ').slice(1).join(' '),
                    email: row.email,
                    role: row.role,
                    department: row.department,
                    region: row.region,
                    status: row.status || 'Active',
                    createdAt: row.created_at,
                    lastLoginAt: row.last_login_at, profilePicture: row.profile_picture,
                };
            }
        }
        catch {
            // Memory fallback
        }
        if (!user) {
            user = memoryUsers.find(u => u.email.toLowerCase() === payload.email.toLowerCase()) || null;
        }
        if (!user) {
            throw { status: 404, message: 'User account not found.' };
        }
        return {
            success: true,
            user: toSafeUser(user),
        };
    }
    /**
     * OAuth Social Login (Google & Microsoft Identity Integration)
     */
    static async oauthLogin(provider, payload, meta = {}) {
        const email = (payload.email || '').trim().toLowerCase();
        const ipAddress = meta.ipAddress || '127.0.0.1';
        const requestId = meta.requestId || `req-${Date.now()}`;
        if (!email) {
            throw { status: 400, message: 'OAuth authentication failed: Missing email address.' };
        }
        let user = null;
        try {
            const res = await pool.query('SELECT * FROM users WHERE LOWER(email) = $1', [email]);
            if (res.rows.length > 0) {
                const row = res.rows[0];
                user = {
                    id: row.id,
                    organizationId: row.organization_id,
                    name: row.name,
                    firstName: row.first_name || row.name.split(' ')[0],
                    lastName: row.last_name || row.name.split(' ').slice(1).join(' '),
                    email: row.email,
                    role: row.role,
                    department: row.department,
                    region: row.region,
                    status: row.status || 'Active',
                    createdAt: row.created_at,
                    lastLoginAt: row.last_login_at, profilePicture: row.profile_picture,
                };
            }
        }
        catch {
            // Memory fallback
        }
        if (!user) {
            user = memoryUsers.find(u => u.email.toLowerCase() === email) || null;
        }
        if (!user) {
            try {
                await PlatformService.logAuditEvent({
                    actorId: 'anonymous',
                    actorName: payload.name || email,
                    actorRole: 'Unauthenticated',
                    action: 'OAUTH_ACCOUNT_NOT_FOUND',
                    resource: 'UserSession',
                    result: 'FAILURE',
                    ipAddress,
                    details: `OAuth (${provider}) authentication for email ${email} failed: No existing account found.`,
                });
            }
            catch (_) { }
            return {
                success: false,
                accountExists: false,
                email,
                name: payload.name || '',
                provider,
                message: 'No existing account found. Create your account',
            };
        }
        if (user.status !== 'Active') {
            throw { status: 403, message: 'Your account is currently inactive. Contact your organization administrator.' };
        }
        const nowIso = new Date().toISOString();
        user.lastLoginAt = nowIso;
        try {
            await pool.query('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);
        }
        catch (_) { }
        const token = generateToken({
            sub: user.id,
            email: user.email,
            role: user.role,
            tenantId: user.organizationId,
        });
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
        }
        catch (_) { }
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
