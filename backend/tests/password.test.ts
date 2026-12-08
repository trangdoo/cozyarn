import bcrypt from 'bcrypt';
import { hashPassword, sha256Hex, verifyPassword } from '../src/shared/password';

describe('ADR-002 Legacy Password Compatibility (P3)', () => {
  it('verifies standard V3 $2b$(plaintext) hash without rehash', async () => {
    const hash = await hashPassword('CozyYarn2026');
    expect(hash.startsWith('$2b$')).toBe(true);

    expect(await verifyPassword('CozyYarn2026', hash)).toEqual({
      valid: true,
      needsRehash: false,
    });
    expect(await verifyPassword('WrongPass', hash)).toEqual({
      valid: false,
      needsRehash: false,
    });
  });

  it('verifies legacy Laravel bcrypt_$2y(sha256_hex(plaintext)) and flags needsRehash=true', async () => {
    const plain = 'UserLegacy123';
    const digest = sha256Hex(plain);
    const nodeHash = await bcrypt.hash(digest, 10);
    const legacyLaravelHash = `$2y$${nodeHash.slice(4)}`;

    const res = await verifyPassword(plain, legacyLaravelHash);
    expect(res).toEqual({ valid: true, needsRehash: true });

    const wrong = await verifyPassword('WrongLegacy', legacyLaravelHash);
    expect(wrong).toEqual({ valid: false, needsRehash: false });
  });
});
