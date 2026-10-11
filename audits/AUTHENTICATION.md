# ARSP CRM — Authentication & Session Management (AUTHENTICATION.md)

## 1. Overview & Security Design

The ARSP CRM Authentication system manages identity verification, session state restoration, password hashing, rate limiting, and security telemetry logging across all 9 organization roles.

```text
  Client Login Request (POST /api/v1/auth/login)
           │
           ▼
  ┌────────────────────────────────────────────────────────┐
  │  Rate Limiter Check (checkLoginRateLimit)             │
  │  - IP Address Sliding Window (5 attempts / 60s)       │
  │  - 3-Minute Lockout on Threshold Exceeded              │
  └────────────────────────────────────────────────────────┘
           │
           ▼
  ┌────────────────────────────────────────────────────────┐
  │  User Credential Lookup                                │
  │  - PostgreSQL DB lookup (or Resilient Memory Fallback) │
  └────────────────────────────────────────────────────────┘
           │
           ▼
  ┌────────────────────────────────────────────────────────┐
  │  Password Verification (verifyPassword)                │
  │  - bcrypt Salt Hashing Comparison                      │
  └────────────────────────────────────────────────────────┘
           │
           ▼
  ┌────────────────────────────────────────────────────────┐
  │  Token Issuance (generateToken)                        │
  │  - Signs JWT payload with sub, email, role, tenantId   │
  │  - Emits Platform & Audit Security Events             │
  └────────────────────────────────────────────────────────┘
```

---

## 2. JWT Token Lifecycle

### Token Structure & Claims

Authentication tokens are standard JSON Web Tokens (JWT) signed using HMAC SHA-256 (`HS256`).

```typescript
export interface JwtPayload {
  sub: string;         // User ID (e.g. 'u-liam')
  email: string;       // User Email ('sales.exec@acme.com')
  role: string;        // User Role ('Sales Executive')
  name?: string;       // User Full Name ('Liam Cooper')
  tenantId?: string;   // Organization Tenant ID ('tenant-acme')
  department?: string; // Department Scope ('Enterprise Sales')
  region?: string;     // Region Scope ('North America')
  iat?: number;        // Issued At Timestamp
  exp?: number;        // Expiration Timestamp (default 24h)
}
```

### Token Signing & Verification Functions (`backend/src/auth/crypto.ts`)

```typescript
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'arsp-crm-enterprise-super-secret-key-2026';

export function generateToken(payload: Partial<JwtPayload>): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
}

export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
}
```

---

## 3. Password Security & Hashing

All user passwords are stored as cryptographic hashes using `bcrypt` (with standard salt rounds).

- **Default Seed Accounts**: Default password for seeded accounts is `Password123!`.
- **Hash Verification**:

```typescript
import bcrypt from 'bcryptjs';

export function hashPassword(password: string): string {
  const salt = bcrypt.genSaltSync(10);
  return bcrypt.hashSync(password, salt);
}

export function verifyPassword(password: string, hash: string): boolean {
  try {
    return bcrypt.compareSync(password, hash);
  } catch {
    return false;
  }
}
```

---

## 4. Rate Limiting & Brute-Force Prevention

To defend against automated credential stuffing and brute-force attacks, the login endpoint enforces a sliding window rate limiter:

- **Max Attempts**: `5 failed attempts` per IP address.
- **Window Size**: `60 seconds`.
- **Lockout Duration**: `3 minutes` (180 seconds) when threshold is exceeded.

```typescript
const MAX_LOGIN_ATTEMPTS = 5;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const LOCKOUT_DURATION_MS = 3 * 60 * 1000;

function checkLoginRateLimit(ipAddress: string): { allowed: boolean; remainingAttempts: number; retryAfterSec?: number } {
  const now = Date.now();
  const record = loginRateLimitMap.get(ipAddress);

  if (!record) {
    return { allowed: true, remainingAttempts: MAX_LOGIN_ATTEMPTS };
  }

  if (record.lockedUntil && now < record.lockedUntil) {
    const retryAfterSec = Math.ceil((record.lockedUntil - now) / 1000);
    return { allowed: false, remainingAttempts: 0, retryAfterSec };
  }

  return { allowed: true, remainingAttempts: MAX_LOGIN_ATTEMPTS - record.attempts };
}
```

---

## 5. Development & Test Demo Tokens

For development, local offline demonstration, and automated test suite execution, the system supports dynamic demo tokens:

| Token Key | Identity | Default Assigned Role | Default Tenant |
| :--- | :--- | :--- | :--- |
| `demo-platform-token` | Diana Vance | Platform Admin | `tenant-acme` |
| `demo-org-token` | Arthur Pendelton | Organization Admin | `tenant-acme` |
| `demo-regional-token` | Sophia Chen | Regional Manager | `tenant-acme` |
| `demo-dept-token` | Marcus Sterling | Department Head | `tenant-acme` |
| `demo-sales-token` | David Kim | Sales Manager | `tenant-acme` |
| `demo-team-token` | Sarah Jenkins | Team Lead | `tenant-acme` |
| `demo-token` / `demo-token-executive-liam` | Liam Cooper | Sales Executive | `tenant-acme` |
| `demo-customer-token` | Elena Rostova | Customer | `tenant-acme` |

*Note: In production environments (`NODE_ENV=production`), standard cryptographically signed JWT tokens are required.*

---

## 6. Authentication API Endpoints (`/api/v1/auth`)

### 1. User Login
- **Endpoint**: `POST /api/v1/auth/login`
- **Request Body**:
  ```json
  {
    "email": "sales.exec@acme.com",
    "password": "Password123!"
  }
  ```
- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Login successful.",
    "token": "eyJhbGciOiJIUzI1Ni...",
    "user": {
      "id": "u-liam",
      "email": "sales.exec@acme.com",
      "name": "Liam Cooper",
      "role": "Sales Executive",
      "tenantId": "tenant-acme",
      "department": "Enterprise Sales",
      "region": "North America"
    },
    "clientIp": "127.0.0.1",
    "loginTime": "2026-10-02T08:00:00.000Z"
  }
  ```

### 2. Verify / Restore Session
- **Endpoint**: `GET /api/v1/auth/me`
- **Header**: `Authorization: Bearer <token>`
- **Response (`200 OK`)**: Returns verified current user context and IP metadata.

### 3. User Registration
- **Endpoint**: `POST /api/v1/auth/register`
- **Request Body**: Accepts user details, organization ID, and role.
- **Response (`201 Created`)**: Returns created user record and initial token.

### 4. User Logout
- **Endpoint**: `POST /api/v1/auth/logout`
- **Response (`200 OK`)**: Invalidates client session.

---

## 7. Security Event Telemetry

Every authentication event (successful login, failed password attempt, rate limit breach, token expiration) emits structured audit events via `PlatformService.logSecurityEvent` and `PlatformService.logAuditEvent`.
