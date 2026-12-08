import { PoolConnection } from 'mysql2/promise';
import { getPool } from './pool';

const DEADLOCK_ERRNOS = new Set([1213, 1205]); // ER_LOCK_DEADLOCK, ER_LOCK_WAIT_TIMEOUT

export interface TransactionOptions {
  maxDeadlockRetries?: number;
}

/**
 * Thực thi một transaction trên DUY NHẤT một MySQL connection,
 * đảm bảo rollback & release ở finally, có retry giới hạn khi gặp deadlock.
 */
export async function withTransaction<T>(
  fn: (conn: PoolConnection) => Promise<T>,
  options: TransactionOptions = {},
): Promise<T> {
  const maxRetries = options.maxDeadlockRetries ?? 2;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const conn = await getPool().getConnection();
    try {
      await conn.beginTransaction();
      const result = await fn(conn);
      await conn.commit();
      return result;
    } catch (err) {
      try {
        await conn.rollback();
      } catch {
        // ignore rollback error if connection dropped
      }

      const errno = (err as { errno?: number })?.errno;
      if (errno && DEADLOCK_ERRNOS.has(errno) && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 40 * (attempt + 1)));
        continue;
      }
      throw err;
    } finally {
      conn.release();
    }
  }

  throw new Error('Transaction retry exhausted');
}
