import { Router } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { getPool } from '../../database/pool';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { getIo } from '../../realtime/socket';
import { ForbiddenError, NotFoundError } from '../../shared/errors';

const SendMessageSchema = z.object({
  content: z.string().trim().min(1).max(2000),
});

export function createChatRouter(): Router {
  const router = Router();
  router.use(requireAuth);

  // List threads (User sees own threads, Admin sees all)
  router.get('/', async (req, res, next) => {
    try {
      const isAdmin = req.user!.role === 'admin';
      const [rows] = await getPool().execute<RowDataPacket[]>(
        isAdmin
          ? `SELECT t.*, u.name AS user_name FROM chat_threads t JOIN users u ON u.id = t.user_id ORDER BY t.pinned DESC, t.updated_at DESC LIMIT 100`
          : `SELECT t.*, u.name AS user_name FROM chat_threads t JOIN users u ON u.id = t.user_id WHERE t.user_id = ? ORDER BY t.updated_at DESC LIMIT 50`,
        isAdmin ? [] : [req.user!.id],
      );
      res.json(
        rows.map((r) => ({
          id: String(r.id),
          userId: String(r.user_id),
          userName: String(r.user_name),
          threadKey: r.thread_key,
          title: r.title,
          lastPreview: r.last_preview,
          pinned: Boolean(r.pinned),
          muted: Boolean(r.muted),
          updatedAt: r.updated_at,
        })),
      );
    } catch (err) {
      next(err);
    }
  });

  // Get or create default support thread for logged-in user
  router.post('/support', async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const [existing] = await getPool().execute<RowDataPacket[]>(
        "SELECT id, title FROM chat_threads WHERE user_id = ? AND thread_key = 'shop-support' LIMIT 1",
        [userId],
      );
      if (existing[0]) {
        res.json({ id: String(existing[0].id), title: existing[0].title });
        return;
      }
      const [ins] = await getPool().execute<ResultSetHeader>(
        `INSERT INTO chat_threads (user_id, thread_key, title, type)
         VALUES (?, 'shop-support', 'Hỗ trợ CozyYarn', 'shop')`,
        [userId],
      );
      res.status(201).json({ id: String(ins.insertId), title: 'Hỗ trợ CozyYarn' });
    } catch (err) {
      next(err);
    }
  });

  // List messages in thread (supports sinceId for reconnect recovery)
  router.get('/:id/messages', async (req, res, next) => {
    try {
      const threadId = String(req.params.id);
      const [tRows] = await getPool().execute<RowDataPacket[]>(
        'SELECT id, user_id FROM chat_threads WHERE id = ? LIMIT 1',
        [threadId],
      );
      if (!tRows[0]) throw new NotFoundError('Không tìm thấy cuộc trò chuyện.');
      if (String(tRows[0].user_id) !== req.user!.id && req.user!.role !== 'admin') {
        throw new ForbiddenError('Không có quyền xem cuộc trò chuyện này.');
      }

      const sinceId = Number(req.query.sinceId || 0);
      const [msgs] = await getPool().execute<RowDataPacket[]>(
        `SELECT m.id, m.sender_id, m.sender_type, m.content, m.image_url, m.created_at, u.name AS sender_name
         FROM messages m
         JOIN users u ON u.id = m.sender_id
         WHERE m.thread_id = ? AND m.id > ?
         ORDER BY m.id ASC
         LIMIT 100`,
        [threadId, sinceId],
      );

      res.json(
        msgs.map((m) => ({
          id: String(m.id),
          threadId,
          senderId: String(m.sender_id),
          senderName: String(m.sender_name),
          senderType: String(m.sender_type),
          content: m.content,
          imageUrl: m.image_url,
          createdAt: m.created_at,
        })),
      );
    } catch (err) {
      next(err);
    }
  });

  // Persist message FIRST, then emit via Socket.IO
  router.post('/:id/messages', validate({ body: SendMessageSchema }), async (req, res, next) => {
    try {
      const threadId = String(req.params.id);
      const [tRows] = await getPool().execute<RowDataPacket[]>(
        'SELECT id, user_id FROM chat_threads WHERE id = ? LIMIT 1',
        [threadId],
      );
      if (!tRows[0]) throw new NotFoundError('Không tìm thấy cuộc trò chuyện.');
      const isOwner = String(tRows[0].user_id) === req.user!.id;
      const isAdmin = req.user!.role === 'admin';
      if (!isOwner && !isAdmin) {
        throw new ForbiddenError('Không có quyền gửi tin nhắn vào cuộc trò chuyện này.');
      }

      const senderType = isAdmin && !isOwner ? 'shop' : 'user';
      const content = String(req.body.content);

      const [ins] = await getPool().execute<ResultSetHeader>(
        `INSERT INTO messages (sender_id, thread_id, sender_type, content, is_read)
         VALUES (?, ?, ?, ?, 0)`,
        [req.user!.id, threadId, senderType, content],
      );

      await getPool().execute(
        'UPDATE chat_threads SET last_preview = ?, updated_at = NOW() WHERE id = ?',
        [content.slice(0, 280), threadId],
      );

      const messageDto = {
        id: String(ins.insertId),
        threadId,
        senderId: req.user!.id,
        senderName: req.user!.name,
        senderType,
        content,
        imageUrl: null,
        createdAt: new Date().toISOString(),
      };

      const io = getIo();
      if (io) {
        io.to(`thread:${threadId}`).emit('chat:message', messageDto);
        io.to('admin:inbox').emit('chat:message', messageDto);
      }

      res.status(201).json(messageDto);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
