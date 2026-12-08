import { Job, Worker } from 'bullmq';
import { RowDataPacket } from 'mysql2/promise';
import { env } from './config/env';
import { closePool, getPool } from './database/pool';
import { COZYARN_QUEUE_NAME, getJobsQueue, getRedisConnection } from './jobs/queue';
import { logger } from './shared/logger';

async function handleJob(job: Job): Promise<void> {
  logger.info('Processing BullMQ job', { jobId: job.id, name: job.name });
  const pool = getPool();

  if (job.name === 'order.created') {
    const data = job.data as { orderId: string; totalAmount: number; paymentMethod: string };
    await pool.execute(
      `INSERT IGNORE INTO admin_notifications (notif_key, type, title, content, link)
       VALUES (?, 'order_new', ?, ?, ?)`,
      [
        `order_new_${data.orderId}`,
        `Đơn hàng mới #DH${data.orderId}`,
        `Phương thức: ${data.paymentMethod.toUpperCase()} · Tổng: ${data.totalAmount.toLocaleString('vi-VN')} ₫`,
        `/admin`,
      ],
    );
    return;
  }

  if (job.name === 'payment.settled') {
    const data = job.data as { orderId: string; userId: string; amount: number };
    await pool.execute(
      `INSERT IGNORE INTO notifications (notif_key, user_id, type, title, content, link)
       VALUES (?, ?, 'order', ?, ?, '/don-hang')`,
      [
        `order_paid_${data.orderId}`,
        data.userId,
        `Thanh toán thành công đơn #DH${data.orderId}`,
        `CozyYarn đã nhận ${data.amount.toLocaleString('vi-VN')} ₫ qua SePay.`,
      ],
    );
    return;
  }

  if (job.name === 'broadcast.deliver') {
    const { broadcastId } = job.data as { broadcastId: string };
    const [bRows] = await pool.execute<RowDataPacket[]>(
      'SELECT * FROM broadcasts WHERE id = ? LIMIT 1',
      [broadcastId],
    );
    const bc = bRows[0];
    if (!bc) return;

    const [users] = await pool.execute<RowDataPacket[]>(
      "SELECT id FROM users WHERE status = 'active'",
    );
    for (const u of users) {
      const uid = String(u.id);
      const [ins] = await pool.execute(
        `INSERT IGNORE INTO broadcast_deliveries (broadcast_id, user_id) VALUES (?, ?)`,
        [broadcastId, uid],
      );
      if ((ins as { affectedRows?: number }).affectedRows) {
        await pool.execute(
          `INSERT IGNORE INTO notifications (notif_key, user_id, type, title, content, link)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [`bc_${broadcastId}_${uid}`, uid, bc.type, bc.title, bc.content, bc.link],
        );
      }
    }
  }
}

async function pollOutbox(): Promise<void> {
  try {
    const pool = getPool();
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT id, job_type, dedupe_key, payload
       FROM outbox_jobs
       WHERE status = 'pending' AND available_at <= NOW()
       ORDER BY id ASC
       LIMIT 25`,
    );
    const queue = getJobsQueue();
    for (const row of rows) {
      const payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload;
      await queue.add(String(row.job_type), payload, {
        jobId: row.dedupe_key ? String(row.dedupe_key) : `outbox_${row.id}`,
      });
      await pool.execute(
        `UPDATE outbox_jobs SET status = 'dispatched', processed_at = NOW() WHERE id = ?`,
        [row.id],
      );
    }
  } catch (err) {
    logger.warn('Outbox poll error', { error: (err as Error).message });
  }
}

const worker = new Worker(COZYARN_QUEUE_NAME, handleJob, {
  connection: getRedisConnection(),
  concurrency: 5,
});

worker.on('failed', (job, err) => {
  logger.error('BullMQ job failed', { jobId: job?.id, name: job?.name, error: err.message });
});

logger.info('CozyYarn V3 Worker & Outbox Dispatcher started', {
  env: env.NODE_ENV,
  queue: COZYARN_QUEUE_NAME,
});

const outboxTimer = setInterval(() => void pollOutbox(), 5000);

async function shutdown(signal: string): Promise<void> {
  logger.info(`Worker received ${signal}, shutting down...`);
  clearInterval(outboxTimer);
  await worker.close();
  await closePool();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
