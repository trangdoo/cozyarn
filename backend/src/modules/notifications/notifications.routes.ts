import { Router } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { getPool } from '../../database/pool';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';

const CreateBroadcastSchema = z.object({
  title: z.string().trim().min(2).max(200),
  content: z.string().trim().min(2).max(2000),
  link: z.string().max(300).optional(),
  sendAt: z.string().datetime().optional(),
});

export function createNotificationsRouter(): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/', async (req, res, next) => {
    try {
      const [rows] = await getPool().execute<RowDataPacket[]>(
        `SELECT id, type, title, content, link, is_read, created_at
         FROM notifications
         WHERE user_id = ?
         ORDER BY created_at DESC, id DESC
         LIMIT 50`,
        [req.user!.id],
      );
      const unreadCount = rows.filter((r) => !r.is_read).length;
      res.json({
        unreadCount,
        items: rows.map((r) => ({
          id: String(r.id),
          type: r.type,
          title: r.title,
          content: r.content,
          link: r.link,
          isRead: Boolean(r.is_read),
          createdAt: r.created_at,
        })),
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/read-all', async (req, res, next) => {
    try {
      await getPool().execute(
        'UPDATE notifications SET is_read = 1, read_at = NOW() WHERE user_id = ? AND is_read = 0',
        [req.user!.id],
      );
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/admin/broadcasts',
    requireRole('admin'),
    validate({ body: CreateBroadcastSchema }),
    async (req, res, next) => {
      try {
        const b = req.body as z.infer<typeof CreateBroadcastSchema>;
        const sendAt = b.sendAt ? new Date(b.sendAt) : new Date();
        const [ins] = await getPool().execute<ResultSetHeader>(
          `INSERT INTO broadcasts (sender_id, type, title, content, link, recipients, send_at)
           VALUES (?, 'promo', ?, ?, ?, 'all', ?)`,
          [req.user!.id, b.title, b.content, b.link ?? null, sendAt],
        );
        const broadcastId = String(ins.insertId);
        await getPool().execute(
          `INSERT INTO outbox_jobs (job_type, dedupe_key, payload, available_at)
           VALUES ('broadcast.deliver', ?, ?, ?)
           ON DUPLICATE KEY UPDATE id = id`,
          [`broadcast_${broadcastId}`, JSON.stringify({ broadcastId }), sendAt],
        );
        res.status(201).json({ id: broadcastId, title: b.title, sendAt });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
