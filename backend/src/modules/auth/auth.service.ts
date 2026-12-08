import crypto from 'crypto';
import { env } from '../../config/env';
import { signAccessToken } from '../../middleware/auth';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
} from '../../shared/errors';
import { hashPassword, sha256Hex, verifyPassword } from '../../shared/password';
import { AuthRepository, UserRow } from './auth.repository';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  avatar: string | null;
  role: string;
  status: string;
}

export interface SessionResult {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
}

export interface RequestContextMeta {
  userAgent?: string;
  ipAddress?: string;
}

export class AuthService {
  constructor(private readonly repo: AuthRepository = new AuthRepository()) {}

  async register(
    input: { name: string; email: string; password: string; phone?: string },
    meta: RequestContextMeta = {},
  ): Promise<SessionResult> {
    const existing = await this.repo.findUserByEmail(input.email);
    if (existing) {
      throw new ConflictError('Email này đã được đăng ký.');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await this.repo.createUser({
      name: input.name.trim(),
      email: input.email.toLowerCase().trim(),
      passwordHash,
      phone: input.phone ?? null,
    });

    return this.issueSession(user, meta);
  }

  async login(
    input: { email: string; password: string },
    meta: RequestContextMeta = {},
  ): Promise<SessionResult> {
    const user = await this.repo.findUserByEmail(input.email);
    if (!user) {
      throw new UnauthorizedError('Email hoặc mật khẩu không chính xác.');
    }

    const { valid, needsRehash } = await verifyPassword(input.password, user.password);
    if (!valid) {
      throw new UnauthorizedError('Email hoặc mật khẩu không chính xác.');
    }

    if (user.status !== 'active') {
      throw new ForbiddenError('Tài khoản của bạn đã bị khóa.');
    }

    if (needsRehash) {
      const upgraded = await hashPassword(input.password);
      await this.repo.updatePassword(user.id, upgraded);
    }

    return this.issueSession(user, meta);
  }

  async refresh(rawRefreshToken: string, meta: RequestContextMeta = {}): Promise<SessionResult> {
    if (!rawRefreshToken) {
      throw new UnauthorizedError('Thiếu refresh token.');
    }

    const record = await this.repo.findRefreshTokenByHash(sha256Hex(rawRefreshToken));
    if (!record) {
      throw new UnauthorizedError('Refresh token không hợp lệ.');
    }

    if (record.revoked_at) {
      // Phát hiện replay token đã thu hồi -> thu hồi toàn bộ session của user
      await this.repo.revokeAllUserRefreshTokens(record.user_id);
      throw new UnauthorizedError('Phiên đăng nhập đã bị thu hồi. Vui lòng đăng nhập lại.');
    }

    if (new Date(record.expires_at).getTime() <= Date.now()) {
      throw new UnauthorizedError('Refresh token đã hết hạn.');
    }

    const user = await this.repo.findUserById(record.user_id);
    if (!user || user.status !== 'active') {
      throw new ForbiddenError('Tài khoản không còn hoạt động.');
    }

    await this.repo.revokeRefreshToken(record.id);
    return this.issueSession(user, meta);
  }

  async logout(rawRefreshToken?: string): Promise<void> {
    if (!rawRefreshToken) return;
    const record = await this.repo.findRefreshTokenByHash(sha256Hex(rawRefreshToken));
    if (record && !record.revoked_at) {
      await this.repo.revokeRefreshToken(record.id);
    }
  }

  async forgotPassword(email: string): Promise<{ message: string; devToken?: string }> {
    const user = await this.repo.findUserByEmail(email);
    if (!user) {
      return { message: 'Nếu email tồn tại, hướng dẫn đặt lại mật khẩu đã được gửi.' };
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    await this.repo.upsertPasswordResetToken(user.email, sha256Hex(rawToken));

    return {
      message: 'Nếu email tồn tại, hướng dẫn đặt lại mật khẩu đã được gửi.',
      ...(env.NODE_ENV !== 'production' ? { devToken: rawToken } : {}),
    };
  }

  async resetPassword(input: {
    email: string;
    token: string;
    newPassword: string;
  }): Promise<{ message: string }> {
    const record = await this.repo.findPasswordResetToken(input.email);
    if (!record || record.token !== sha256Hex(input.token)) {
      throw new BadRequestError('Mã đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.');
    }

    const createdMs = record.created_at ? new Date(record.created_at).getTime() : 0;
    if (Date.now() - createdMs > 60 * 60 * 1000) {
      throw new BadRequestError('Mã đặt lại mật khẩu đã hết hạn (quá 60 phút).');
    }

    const user = await this.repo.findUserByEmail(input.email);
    if (!user) {
      throw new BadRequestError('Tài khoản không tồn tại.');
    }

    await this.repo.updatePassword(user.id, await hashPassword(input.newPassword));
    await this.repo.deletePasswordResetToken(input.email);
    await this.repo.revokeAllUserRefreshTokens(user.id);

    return { message: 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.' };
  }

  private async issueSession(user: UserRow, meta: RequestContextMeta): Promise<SessionResult> {
    const accessToken = signAccessToken({ id: user.id, email: user.email, role: user.role });
    const refreshToken = crypto.randomBytes(48).toString('base64url');
    const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

    await this.repo.insertRefreshToken({
      userId: user.id,
      tokenHash: sha256Hex(refreshToken),
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
      expiresAt,
    });

    return {
      user: {
        id: String(user.id),
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        avatar: user.avatar,
        role: user.role,
        status: user.status,
      },
      accessToken,
      refreshToken,
    };
  }
}
