import crypto from 'crypto';
import bcrypt from 'bcrypt';

const BCRYPT_COST = 12;

export interface PasswordVerifyResult {
  valid: boolean;
  needsRehash: boolean;
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_COST);
}

/**
 * ADR-002: Xác thực mật khẩu hỗ trợ cả:
 * 1) V3 chuẩn: bcrypt($2b$, plaintext)
 * 2) Legacy Laravel (ClientPasswordNormalizer.php): bcrypt($2y$, sha256_hex(plaintext))
 *    -> trả về needsRehash=true để nâng cấp mượt sang $2b$(plaintext) ngay khi login thành công.
 */
export async function verifyPassword(
  plain: string,
  storedHash: string,
): Promise<PasswordVerifyResult> {
  if (!storedHash || !plain) {
    return { valid: false, needsRehash: false };
  }

  const isLegacyPrefix = storedHash.startsWith('$2y$');
  const normalizedHash = isLegacyPrefix ? `$2b$${storedHash.slice(4)}` : storedHash;

  // 1. Thử chuẩn V3 trực tiếp trên plaintext
  if (await bcrypt.compare(plain, normalizedHash)) {
    return { valid: true, needsRehash: isLegacyPrefix };
  }

  // 2. Fallback Legacy: Laravel lưu bcrypt(SHA-256 hex của plaintext)
  const legacyDigest = sha256Hex(plain);
  if (await bcrypt.compare(legacyDigest, normalizedHash)) {
    return { valid: true, needsRehash: true };
  }

  return { valid: false, needsRehash: false };
}
