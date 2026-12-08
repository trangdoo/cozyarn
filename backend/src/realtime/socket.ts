import { Server as HttpServer } from 'http';
import jwt from 'jsonwebtoken';
import { RowDataPacket } from 'mysql2/promise';
import { Server as SocketServer } from 'socket.io';
import { env } from '../config/env';
import { getPool } from '../database/pool';
import { logger } from '../shared/logger';

let ioInstance: SocketServer | null = null;

export function getIo(): SocketServer | null {
  return ioInstance;
}

export function attachSocketServer(httpServer: HttpServer): SocketServer {
  const io = new SocketServer(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    },
  });

  // Verify JWT + active status on every socket connection/reconnect
  io.use(async (socket, next) => {
    try {
      const token =
        (socket.handshake.auth?.token as string | undefined) ||
        (socket.handshake.headers.authorization || '').replace(/^Bearer\s+/i, '');
      if (!token) return next(new Error('UNAUTHORIZED'));

      const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as { sub: string };
      const [rows] = await getPool().execute<RowDataPacket[]>(
        'SELECT id, name, role, status FROM users WHERE id = ? LIMIT 1',
        [payload.sub],
      );
      const user = rows[0];
      if (!user || user.status !== 'active') {
        return next(new Error('FORBIDDEN'));
      }

      socket.data.user = {
        id: String(user.id),
        name: String(user.name),
        role: String(user.role),
      };
      return next();
    } catch {
      return next(new Error('UNAUTHORIZED'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user as { id: string; name: string; role: string };
    void socket.join(`user:${user.id}`);
    if (user.role === 'admin') {
      void socket.join('admin:inbox');
    }

    socket.on('thread:join', async (threadId: string, ack?: (res: { ok: boolean }) => void) => {
      try {
        const [rows] = await getPool().execute<RowDataPacket[]>(
          'SELECT id, user_id FROM chat_threads WHERE id = ? LIMIT 1',
          [String(threadId)],
        );
        const thread = rows[0];
        if (!thread) {
          ack?.({ ok: false });
          return;
        }
        // Strict room authorization: owner or admin only
        if (String(thread.user_id) !== user.id && user.role !== 'admin') {
          ack?.({ ok: false });
          return;
        }
        await socket.join(`thread:${threadId}`);
        ack?.({ ok: true });
      } catch {
        ack?.({ ok: false });
      }
    });

    socket.on('disconnect', () => {
      logger.info('Socket disconnected', { userId: user.id });
    });
  });

  ioInstance = io;
  return io;
}
