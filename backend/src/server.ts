import http from 'http';
import { createApp } from './app';
import { env } from './config/env';
import { closePool } from './database/pool';
import { logger } from './shared/logger';

const app = createApp();
const server = http.createServer(app);

server.listen(env.API_PORT, () => {
  logger.info('CozyYarn V3 API started', {
    port: env.API_PORT,
    env: env.NODE_ENV,
  });
});

async function shutdown(signal: string): Promise<void> {
  logger.info(`Received ${signal}, shutting down gracefully...`);
  server.close(async () => {
    await closePool();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
