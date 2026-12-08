import { env } from './config/env';
import { closePool } from './database/pool';
import { logger } from './shared/logger';

/**
 * Worker entrypoint cho BullMQ (email, scheduled broadcast, RAG indexing).
 * Dùng chung codebase/image với API, khởi chạy bằng `node dist/worker.js`.
 * Các job processors sẽ được đăng ký từ Phase 7 & Phase 10.
 */
logger.info('CozyYarn V3 Worker entrypoint booted (skeleton)', {
  env: env.NODE_ENV,
  redisHost: env.REDIS_HOST,
  redisPort: env.REDIS_PORT,
});

const keepAlive = setInterval(() => {
  // Heartbeat placeholder until BullMQ queues are attached in P7/P10
}, 60_000);

async function shutdown(signal: string): Promise<void> {
  logger.info(`Worker received ${signal}, shutting down...`);
  clearInterval(keepAlive);
  await closePool();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
