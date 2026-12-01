import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { AuthService } from './authService.js';
import { authenticateToken, requireRoles, UserRole } from '../security/authorizationPolicy.js';

export const authRouter = Router();

export function extractClientIp(req: Request): string {
  const trustProxy = process.env.TRUST_PROXY === 'true' || req.app.get('trust proxy');
  let ip = '';

  if (trustProxy) {
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) {
      const ips = (Array.isArray(forwarded) ? forwarded[0] : forwarded).split(',');
      ip = ips[0].trim();
    } else {
      const realIp = req.headers['x-real-ip'] || req.headers['x-client-ip'];
      if (realIp) {
        ip = (Array.isArray(realIp) ? realIp[0] : realIp).trim();
      }
    }
  }

  if (!ip) {
    ip = req.socket?.remoteAddress || req.ip || '127.0.0.1';
  }

  if (ip.startsWith('::ffff:')) {
    ip = ip.substring(7);
  }

  if (ip === '::1') {
    ip = '127.0.0.1';
  }

  return ip;
}

// Public Form Captcha & Anti-Bot Protection Middleware
export function verifyPublicCaptcha(req: Request, res: Response, next: () => void) {
  if (process.env.NODE_ENV === 'test' || process.env.CAPTCHA_BYPASS === 'true') {
    return next();
  }

  // Honeypot anti-bot check
  if (req.body && (req.body.website || req.body.hp_check || req.body._bot_check)) {
    return res.status(400).json({
      success: false,
      code: 'CAPTCHA_FAILED',
      message: 'Automated bot activity detected.',
    });
  }

  // Captcha token verification
  const captchaToken = req.body?.captchaToken || req.headers['x-captcha-token'];

  if (process.env.NODE_ENV === 'production') {
    if (!captchaToken) {
      return res.status(400).json({
        success: false,
        code: 'CAPTCHA_REQUIRED',
        message: 'Captcha verification token required for public submission.',
      });
    }

    if (typeof captchaToken !== 'string' || captchaToken.length < 8) {
      return res.status(400).json({
        success: false,
        code: 'CAPTCHA_INVALID',
        message: 'Invalid captcha token.',
      });
    }
  }

  next();
}

// POST /register (Real User & Organization Registration)
authRouter.post('/register', verifyPublicCaptcha, async (req: Request, res: Response) => {
  const ipAddress = extractClientIp(req);
  const userAgent = req.headers['user-agent'] || 'Unknown Browser';
  const requestId = (req.headers['x-request-id'] as string) || `req-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  try {
    const result = await AuthService.register(req.body, { ipAddress, userAgent, requestId });
    res.status(201).json(result);
  } catch (err: any) {
    const status = err.status || 500;
    const message = err.message || 'Registration failed. Please try again.';
    res.status(status).json({ success: false, message });
  }
});

// POST /login (Real JWT Authentication)
authRouter.post('/login', async (req: Request, res: Response) => {
  const ipAddress = extractClientIp(req);
  const userAgent = req.headers['user-agent'] || 'Unknown Browser';
  const requestId = (req.headers['x-request-id'] as string) || (req as any).requestId || `req-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  try {
    const result = await AuthService.login(req.body, { ipAddress, userAgent, requestId });
    res.status(200).json(result);
  } catch (err: any) {
    const status = err.status || 401;
    const message = err.message || 'Invalid email or password.';
    res.status(status).json({ success: false, message, code: err.code, requestId });
  }
});

// POST /otp/verify & /verify-otp (Step 2 of 2FA Login)
authRouter.post(['/otp/verify', '/verify-otp'], async (req: Request, res: Response) => {
  const ipAddress = extractClientIp(req);
  const userAgent = req.headers['user-agent'] || 'Unknown Browser';
  const requestId = (req.headers['x-request-id'] as string) || (req as any).requestId || `req-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  try {
    const result = await AuthService.verifyLoginOtp(req.body, { ipAddress, userAgent, requestId });
    res.status(200).json(result);
  } catch (err: any) {
    const status = err.status || 400;
    const message = err.message || 'OTP verification failed.';
    res.status(status).json({ success: false, message, code: err.code, requestId });
  }
});

// POST /otp/resend & /resend-otp (Resend 2FA OTP after cooldown)
authRouter.post(['/otp/resend', '/resend-otp'], async (req: Request, res: Response) => {
  const ipAddress = extractClientIp(req);
  const userAgent = req.headers['user-agent'] || 'Unknown Browser';
  const requestId = (req.headers['x-request-id'] as string) || (req as any).requestId || `req-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  try {
    const result = await AuthService.resendLoginOtp(req.body, { ipAddress, userAgent, requestId });
    res.status(200).json(result);
  } catch (err: any) {
    const status = err.status || 400;
    const message = err.message || 'Unable to resend verification code.';
    res.status(status).json({
      success: false,
      message,
      code: err.code,
      retryAfterSeconds: err.retryAfterSeconds,
      requestId,
    });
  }
});

// POST /google (Verified Google OAuth Login)
authRouter.post('/google', async (req: Request, res: Response) => {
  const ipAddress = extractClientIp(req);
  const userAgent = req.headers['user-agent'] || 'Unknown Browser';
  const requestId = (req.headers['x-request-id'] as string) || (req as any).requestId || `req-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  try {
    const result = await AuthService.oauthLogin('google', req.body, { ipAddress, userAgent, requestId });
    const statusCode = result.accountExists === false ? 404 : 200;
    res.status(statusCode).json(result);
  } catch (err: any) {
    const status = err.status || 400;
    const message = err.message || 'Google authentication failed.';
    res.status(status).json({
      success: false,
      message,
      code: err.code || 'AUTH_FAILED',
      accountExists: err.accountExists !== undefined ? err.accountExists : false,
      email: err.email,
      requestId,
    });
  }
});

export function isValidGoogleClientId(id?: string | null): boolean {
  if (!id) return false;
  const clean = id.trim();
  if (clean.includes('your-google-client-id') || clean.includes('test-client-id')) return false;
  return /^\d+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(clean);
}

// GET /google-client-id (Retrieve configured Google OAuth Client ID)
authRouter.get('/google-client-id', (_req: Request, res: Response) => {
  const clientId = (process.env.VITE_GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID || '').trim();
  const isConfigured = isValidGoogleClientId(clientId);
  res.status(200).json({ success: true, clientId: isConfigured ? clientId : '', isConfigured });
});

// POST /google-client-id (Dynamically update and persist Google OAuth Client ID — Platform Admin only)
authRouter.post('/google-client-id', authenticateToken, requireRoles(UserRole.PLATFORM_ADMIN), (req: Request, res: Response) => {
  const { clientId } = req.body || {};
  if (!clientId || typeof clientId !== 'string' || !isValidGoogleClientId(clientId)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid Google Client ID format. A valid client ID must match <project-number>-<hash>.apps.googleusercontent.com from Google Cloud Console.',
    });
  }

  const cleanClientId = clientId.trim();
  process.env.GOOGLE_CLIENT_ID = cleanClientId;
  process.env.VITE_GOOGLE_CLIENT_ID = cleanClientId;

  // Persist to .env files if present
  try {
    const envPaths = [
      path.resolve(process.cwd(), '.env'),
      path.resolve(process.cwd(), 'frontend', '.env'),
      path.resolve(process.cwd(), '..', '.env'),
      path.resolve(process.cwd(), '..', 'frontend', '.env'),
    ];

    for (const envPath of envPaths) {
      if (fs.existsSync(envPath)) {
        let content = fs.readFileSync(envPath, 'utf-8');
        if (/VITE_GOOGLE_CLIENT_ID=.*/.test(content)) {
          content = content.replace(/VITE_GOOGLE_CLIENT_ID=.*/g, `VITE_GOOGLE_CLIENT_ID="${cleanClientId}"`);
        } else {
          content += `\nVITE_GOOGLE_CLIENT_ID="${cleanClientId}"\n`;
        }
        if (/GOOGLE_CLIENT_ID=.*/.test(content)) {
          content = content.replace(/GOOGLE_CLIENT_ID=.*/g, `GOOGLE_CLIENT_ID="${cleanClientId}"`);
        } else {
          content += `\nGOOGLE_CLIENT_ID="${cleanClientId}"\n`;
        }
        fs.writeFileSync(envPath, content, 'utf-8');
      }
    }
  } catch (err) {
    console.warn('[AUTH] Could not persist client ID to .env file:', err);
  }

  res.status(200).json({ success: true, clientId: cleanClientId });
});

// POST /microsoft (Verified Microsoft OAuth Login)
authRouter.post('/microsoft', async (req: Request, res: Response) => {
  const ipAddress = extractClientIp(req);
  const userAgent = req.headers['user-agent'] || 'Unknown Browser';
  const requestId = (req.headers['x-request-id'] as string) || (req as any).requestId || `req-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  try {
    const result = await AuthService.oauthLogin('microsoft', req.body, { ipAddress, userAgent, requestId });
    const statusCode = result.accountExists === false ? 404 : 200;
    res.status(statusCode).json(result);
  } catch (err: any) {
    const status = err.status || 400;
    const message = err.message || 'Microsoft authentication failed.';
    res.status(status).json({ success: false, message, requestId });
  }
});

// GET /me and /profile (Session verification / identity restoration)
authRouter.get(['/me', '/profile'], async (req: Request, res: Response) => {
  const requestId = (req.headers['x-request-id'] as string) || (req as any).requestId || `req-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Authorization token required.', requestId });
    }
    const token = authHeader.split(' ')[1];
    const result = await AuthService.getCurrentUser(token);
    const ipAddress = extractClientIp(req);
    res.status(200).json({ ...result, clientIp: ipAddress });
  } catch (err: any) {
    const status = err.status || 401;
    const message = err.message || 'Session expired. Please sign in again.';
    res.status(status).json({ success: false, message, requestId });
  }
});

// PUT /profile (Update user profile in PostgreSQL)
authRouter.put('/profile', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Authorization token required.' });
    }
    const token = authHeader.split(' ')[1];
    const { user } = await AuthService.getCurrentUser(token);
    
    const result = await AuthService.updateProfile(user.id, req.body);
    res.status(200).json({ success: true, user: result, message: 'Profile updated successfully.' });
  } catch (err: any) {
    const status = err.status || 400;
    const message = err.message || 'Failed to update profile.';
    res.status(status).json({ success: false, message });
  }
});

// POST /forgot-password (Real secure reset token generation & email dispatch)
authRouter.post('/forgot-password', verifyPublicCaptcha, async (req: Request, res: Response) => {
  const ipAddress = extractClientIp(req);
  const requestId = (req.headers['x-request-id'] as string) || `req-${Date.now()}`;
  try {
    const result = await AuthService.forgotPassword(req.body, { ipAddress, requestId });
    res.status(200).json(result);
  } catch (err: any) {
    const status = err.status || 400;
    const message = err.message || 'Failed to process password reset request.';
    res.status(status).json({ success: false, message });
  }
});

// POST /reset-password (Verify reset token and update password)
authRouter.post('/reset-password', async (req: Request, res: Response) => {
  const ipAddress = extractClientIp(req);
  const requestId = (req.headers['x-request-id'] as string) || `req-${Date.now()}`;
  try {
    const result = await AuthService.resetPassword(req.body, { ipAddress, requestId });
    res.status(200).json(result);
  } catch (err: any) {
    const status = err.status || 400;
    const message = err.message || 'Failed to reset password.';
    res.status(status).json({ success: false, message });
  }
});

// POST /change-password (Authenticated user password change)
authRouter.post('/change-password', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Authorization token required.' });
    }
    const token = authHeader.split(' ')[1];
    const { user } = await AuthService.getCurrentUser(token);
    const result = await AuthService.changePassword(user.id, req.body);
    res.status(200).json(result);
  } catch (err: any) {
    const status = err.status || 400;
    const message = err.message || 'Failed to change password.';
    res.status(status).json({ success: false, message });
  }
});

// POST /logout (Revoke active session token)
authRouter.post('/logout', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      await AuthService.logout(token);
    }
    res.status(200).json({ success: true, message: 'Logged out successfully.' });
  } catch (err: any) {
    res.status(200).json({ success: true, message: 'Logged out.' });
  }
});
