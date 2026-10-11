import { Router, Request, Response } from 'express';
import { AuthService } from './authService.js';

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

// POST /register (Real User & Organization Registration)
authRouter.post('/register', async (req: Request, res: Response) => {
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
  const requestId = (req.headers['x-request-id'] as string) || `req-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  try {
    const result = await AuthService.login(req.body, { ipAddress, userAgent, requestId });
    res.status(200).json(result);
  } catch (err: any) {
    const status = err.status || 401;
    const message = err.message || 'Invalid email or password.';
    res.status(status).json({ success: false, message });
  }
});

// POST /google (Verified Google OAuth Login)
authRouter.post('/google', async (req: Request, res: Response) => {
  const ipAddress = extractClientIp(req);
  const userAgent = req.headers['user-agent'] || 'Unknown Browser';
  const requestId = (req.headers['x-request-id'] as string) || `req-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  try {
    const result = await AuthService.oauthLogin('google', req.body, { ipAddress, userAgent, requestId });
    const statusCode = result.accountExists === false ? 404 : 200;
    res.status(statusCode).json(result);
  } catch (err: any) {
    const status = err.status || 400;
    const message = err.message || 'Google authentication failed.';
    res.status(status).json({ success: false, message });
  }
});

// POST /microsoft (Verified Microsoft OAuth Login)
authRouter.post('/microsoft', async (req: Request, res: Response) => {
  const ipAddress = extractClientIp(req);
  const userAgent = req.headers['user-agent'] || 'Unknown Browser';
  const requestId = (req.headers['x-request-id'] as string) || `req-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  try {
    const result = await AuthService.oauthLogin('microsoft', req.body, { ipAddress, userAgent, requestId });
    const statusCode = result.accountExists === false ? 404 : 200;
    res.status(statusCode).json(result);
  } catch (err: any) {
    const status = err.status || 400;
    const message = err.message || 'Microsoft authentication failed.';
    res.status(status).json({ success: false, message });
  }
});

// GET /me (Session verification / identity restoration)
authRouter.get('/me', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Authorization token required.' });
    }
    const token = authHeader.split(' ')[1];
    const result = await AuthService.getCurrentUser(token);
    const ipAddress = extractClientIp(req);
    res.status(200).json({ ...result, clientIp: ipAddress });
  } catch (err: any) {
    const status = err.status || 401;
    const message = err.message || 'Session expired. Please sign in again.';
    res.status(status).json({ success: false, message });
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
authRouter.post('/forgot-password', async (req: Request, res: Response) => {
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
