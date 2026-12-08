import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { RowDataPacket } from 'mysql2/promise';
import { env } from '../config/env';
import { getPool } from '../database/pool';
import { ForbiddenError, UnauthorizedError } from '../shared/errors';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
  status: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

interface AccessJwtPayload {
  sub: string;
  email: string;
  role: string;
}

export function signAccessToken(user: { id: string; email: string; role: string }): string {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.header('authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return next(new UnauthorizedError('Thiếu Access Token.'));
  }

  try {
    const payload = jwt.verify(match[1].trim(), env.JWT_ACCESS_SECRET) as AccessJwtPayload;
    const [rows] = await getPool().execute<RowDataPacket[]>(
      'SELECT id, name, email, role, status FROM users WHERE id = ? LIMIT 1',
      [payload.sub],
    );
    const user = rows[0];
    if (!user) {
      return next(new UnauthorizedError('Tài khoản không tồn tại.'));
    }
    if (user.status !== 'active') {
      return next(new ForbiddenError('Tài khoản đã bị khóa.'));
    }

    req.user = {
      id: String(user.id),
      name: String(user.name),
      email: String(user.email),
      role: String(user.role),
      status: String(user.status),
    };
    return next();
  } catch {
    return next(new UnauthorizedError('Access Token không hợp lệ hoặc đã hết hạn.'));
  }
}

export function requireRole(...allowedRoles: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ForbiddenError('Bạn không có quyền truy cập chức năng này.'));
    }
    next();
  };
}

/**
 * CSRF protection cho các endpoint dùng HttpOnly refresh cookie (POST /refresh, POST /logout).
 */
export function requireSameOriginCsrf(req: Request, _res: Response, next: NextFunction): void {
  const origin = req.header('origin');
  if (!origin) {
    // Non-browser / same-origin CLI or server calls without Origin header
    return next();
  }

  const allowed = env.CORS_ORIGIN.split(',').map((o) => o.trim());
  if (!allowed.includes(origin)) {
    return next(new ForbiddenError('Origin không hợp lệ (CSRF protection).'));
  }
  next();
}
