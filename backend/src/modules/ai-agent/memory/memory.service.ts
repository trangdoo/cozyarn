import { RowDataPacket } from 'mysql2/promise';
import { getPool } from '../../../database/pool';
import { ForbiddenError, NotFoundError } from '../../../shared/errors';
import { AgentActor } from '../core/types';

export class AgentMemoryService {
  async listSessions(actor: AgentActor) {
    if (!actor.userId) return [];
    const [rows] = await getPool().execute<RowDataPacket[]>(
      `SELECT id, role, summary, created_at, updated_at
       FROM agent_sessions
       WHERE user_id = ?
       ORDER BY updated_at DESC
       LIMIT 30`,
      [actor.userId],
    );
    return rows.map((r) => ({
      id: String(r.id),
      role: String(r.role),
      summary: r.summary ? String(r.summary) : null,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  async getMessages(sessionId: string, actor: AgentActor) {
    const [sRows] = await getPool().execute<RowDataPacket[]>(
      'SELECT id, user_id FROM agent_sessions WHERE id = ? LIMIT 1',
      [sessionId],
    );
    if (!sRows[0]) throw new NotFoundError('Không tìm thấy phiên trò chuyện AI.');
    if (sRows[0].user_id && String(sRows[0].user_id) !== actor.userId && actor.role !== 'admin') {
      throw new ForbiddenError('Bạn không có quyền xem phiên trò chuyện này.');
    }

    const [rows] = await getPool().execute<RowDataPacket[]>(
      'SELECT id, role, content, trace_id, created_at FROM agent_messages WHERE session_id = ? ORDER BY id ASC LIMIT 100',
      [sessionId],
    );
    return rows.map((r) => ({
      id: String(r.id),
      role: String(r.role),
      content: String(r.content),
      traceId: r.trace_id ? String(r.trace_id) : null,
      createdAt: r.created_at,
    }));
  }
}
