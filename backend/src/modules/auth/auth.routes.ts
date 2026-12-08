import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env';
import { requireAuth, requireSameOriginCsrf } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { AuthService } from './auth.service';

const REFRESH_COOKIE = 'cozyarn_refresh';

const RegisterSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(100),
  password: z.string().min(6).max(128),
  phone: z.string().trim().max(20).optional(),
});

const LoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const ForgotSchema = z.object({
  email: z.string().trim().email(),
});

const ResetSchema = z.object({
  email: z.string().trim().email(),
  token: z.string().min(10),
  newPassword: z.string().min(6).max(128),
});

function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
    path: '/api/v1/auth',
  });
}

export function createAuthRouter(authService = new AuthService()): Router {
  const router = Router();

  router.post('/register', validate({ body: RegisterSchema }), async (req: Request, res: Response, next) => {
    try {
      const session = await authService.register(req.body, {
        userAgent: req.header('user-agent'),
        ipAddress: req.ip,
      });
      setRefreshCookie(res, session.refreshToken);
      res.status(201).json({ user: session.user, accessToken: session.accessToken });
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', validate({ body: LoginSchema }), async (req: Request, res: Response, next) => {
    try {
      const session = await authService.login(req.body, {
        userAgent: req.header('user-agent'),
        ipAddress: req.ip,
      });
      setRefreshCookie(res, session.refreshToken);
      res.json({ user: session.user, accessToken: session.accessToken });
    } catch (err) {
      next(err);
    }
  });

  router.post('/refresh', requireSameOriginCsrf, async (req: Request, res: Response, next) => {
    try {
      const cookieToken = (req.cookies as Record<string, string> | undefined)?.[REFRESH_COOKIE] || '';
      const session = await authService.refresh(cookieToken, {
        userAgent: req.header('user-agent'),
        ipAddress: req.ip,
      });
      setRefreshCookie(res, session.refreshToken);
      res.json({ user: session.user, accessToken: session.accessToken });
    } catch (err) {
      next(err);
    }
  });

  router.post('/logout', requireSameOriginCsrf, async (req: Request, res: Response, next) => {
    try {
      const cookieToken = (req.cookies as Record<string, string> | undefined)?.[REFRESH_COOKIE];
      await authService.logout(cookieToken);
      res.clearCookie(REFRESH_COOKIE, { path: '/api/v1/auth' });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.get('/me', requireAuth, (req: Request, res: Response) => {
    res.json(req.user);
  });

  router.post('/forgot-password', validate({ body: ForgotSchema }), async (req, res, next) => {
    try {
      res.json(await authService.forgotPassword(req.body.email));
    } catch (err) {
      next(err);
    }
  });

  router.post('/reset-password', validate({ body: ResetSchema }), async (req, res, next) => {
    try {
      res.json(await authService.resetPassword(req.body));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
