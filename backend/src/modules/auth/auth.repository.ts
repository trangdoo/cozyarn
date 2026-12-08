import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { getPool } from '../../database/pool';

export interface UserRow {
  id: string;
  name: string;
  email: string;
  password: string;
  phone: string | null;
  address: string | null;
  avatar: string | null;
  role: string;
  status: string;
}

export interface RefreshTokenRow {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: Date;
  revoked_at: Date | null;
}

export class AuthRepository {
  async findUserByEmail(email: string): Promise<UserRow | null> {
    const [rows] = await getPool().execute<RowDataPacket[]>(
      'SELECT id, name, email, password, phone, address, avatar, role, status FROM users WHERE email = ? LIMIT 1',
      [email.toLowerCase().trim()],
    );
    return (rows[0] as UserRow) ?? null;
  }

  async findUserById(id: string): Promise<UserRow | null> {
    const [rows] = await getPool().execute<RowDataPacket[]>(
      'SELECT id, name, email, password, phone, address, avatar, role, status FROM users WHERE id = ? LIMIT 1',
      [id],
    );
    return (rows[0] as UserRow) ?? null;
  }

  async createUser(input: {
    name: string;
    email: string;
    passwordHash: string;
    phone?: string | null;
  }): Promise<UserRow> {
    const [result] = await getPool().execute<ResultSetHeader>(
      `INSERT INTO users (name, email, password, phone, role, status)
       VALUES (?, ?, ?, ?, 'user', 'active')`,
      [input.name, input.email.toLowerCase().trim(), input.passwordHash, input.phone ?? null],
    );
    const created = await this.findUserById(String(result.insertId));
    if (!created) throw new Error('Failed to fetch created user');
    return created;
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await getPool().execute('UPDATE users SET password = ? WHERE id = ?', [passwordHash, userId]);
  }

  async insertRefreshToken(input: {
    userId: string;
    tokenHash: string;
    userAgent?: string | null;
    ipAddress?: string | null;
    expiresAt: Date;
  }): Promise<void> {
    await getPool().execute(
      `INSERT INTO refresh_tokens (user_id, token_hash, user_agent, ip_address, expires_at)
       VALUES (?, ?, ?, ?, ?)`,
      [input.userId, input.tokenHash, input.userAgent ?? null, input.ipAddress ?? null, input.expiresAt],
    );
  }

  async findRefreshTokenByHash(tokenHash: string): Promise<RefreshTokenRow | null> {
    const [rows] = await getPool().execute<RowDataPacket[]>(
      'SELECT id, user_id, token_hash, expires_at, revoked_at FROM refresh_tokens WHERE token_hash = ? LIMIT 1',
      [tokenHash],
    );
    return (rows[0] as RefreshTokenRow) ?? null;
  }

  async revokeRefreshToken(id: string): Promise<void> {
    await getPool().execute('UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = ?', [id]);
  }

  async revokeAllUserRefreshTokens(userId: string): Promise<void> {
    await getPool().execute(
      'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL',
      [userId],
    );
  }

  async upsertPasswordResetToken(email: string, tokenHash: string): Promise<void> {
    await getPool().execute(
      `INSERT INTO password_reset_tokens (email, token, created_at)
       VALUES (?, ?, NOW())
       ON DUPLICATE KEY UPDATE token = VALUES(token), created_at = NOW()`,
      [email.toLowerCase().trim(), tokenHash],
    );
  }

  async findPasswordResetToken(
    email: string,
  ): Promise<{ email: string; token: string; created_at: Date | null } | null> {
    const [rows] = await getPool().execute<RowDataPacket[]>(
      'SELECT email, token, created_at FROM password_reset_tokens WHERE email = ? LIMIT 1',
      [email.toLowerCase().trim()],
    );
    return (rows[0] as { email: string; token: string; created_at: Date | null }) ?? null;
  }

  async deletePasswordResetToken(email: string): Promise<void> {
    await getPool().execute('DELETE FROM password_reset_tokens WHERE email = ?', [
      email.toLowerCase().trim(),
    ]);
  }
}
