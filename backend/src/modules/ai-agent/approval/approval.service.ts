import crypto from 'crypto';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { getPool } from '../../../database/pool';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../../../shared/errors';
import { AgentActor } from '../core/types';
import { ToolRegistry } from '../tools/registry';

export interface PendingActionRecord {
  approvalId: string;
  toolName: string;
  previewText: string;
  expiresAt: string;
}

export class ApprovalService {
  constructor(private readonly registry: ToolRegistry) {}

  async createPendingAction(input: {
    sessionId: string;
    actor: AgentActor;
    toolName: string;
    validatedArgs: unknown;
    previewText: string;
  }): Promise<PendingActionRecord> {
    const approvalId = `apr_${crypto.randomBytes(12).toString('hex')}`;
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await getPool().execute(
      `INSERT INTO agent_pending_actions
        (id, session_id, requested_by_id, tool_name, args_json, preview_text, status, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
      [
        approvalId,
        input.sessionId,
        input.actor.userId,
        input.toolName,
        JSON.stringify(input.validatedArgs),
        input.previewText,
        expiresAt,
      ],
    );

    return {
      approvalId,
      toolName: input.toolName,
      previewText: input.previewText,
      expiresAt: expiresAt.toISOString(),
    };
  }

  async approve(approvalId: string, actor: AgentActor) {
    const [rows] = await getPool().execute<RowDataPacket[]>(
      'SELECT * FROM agent_pending_actions WHERE id = ? LIMIT 1',
      [approvalId],
    );
    const record = rows[0];
    if (!record) throw new NotFoundError('Không tìm thấy yêu cầu phê duyệt.');

    const tool = this.registry.get(String(record.tool_name));
    if (!tool || !tool.allowedRoles.includes(actor.role)) {
      throw new ForbiddenError('Bạn không có quyền phê duyệt thao tác này.');
    }

    if (record.requested_by_id && String(record.requested_by_id) !== actor.userId && actor.role !== 'admin') {
      throw new ForbiddenError('Chỉ người tạo yêu cầu hoặc Admin mới được duyệt.');
    }

    if (new Date(record.expires_at).getTime() <= Date.now()) {
      await getPool().execute(
        "UPDATE agent_pending_actions SET status = 'EXPIRED', resolved_at = NOW() WHERE id = ? AND status = 'PENDING'",
        [approvalId],
      );
      throw new BadRequestError('Yêu cầu phê duyệt đã hết hạn.');
    }

    // Atomic claim: chỉ 1 request duy nhất chuyển được PENDING -> EXECUTING
    const [claim] = await getPool().execute<ResultSetHeader>(
      "UPDATE agent_pending_actions SET status = 'EXECUTING' WHERE id = ? AND status = 'PENDING'",
      [approvalId],
    );
    if (claim.affectedRows === 0) {
      throw new ConflictError('Yêu cầu phê duyệt đã được xử lý trước đó.');
    }

    try {
      const parsedArgs =
        typeof record.args_json === 'string' ? JSON.parse(record.args_json) : record.args_json;
      const validated = tool.inputSchema.parse(parsedArgs);
      const result = await tool.execute(validated, actor);

      await getPool().execute(
        "UPDATE agent_pending_actions SET status = 'EXECUTED', result_json = ?, resolved_at = NOW() WHERE id = ?",
        [JSON.stringify(result), approvalId],
      );
      return { approvalId, status: 'EXECUTED', result };
    } catch (err) {
      await getPool().execute(
        "UPDATE agent_pending_actions SET status = 'FAILED', result_json = ?, resolved_at = NOW() WHERE id = ?",
        [JSON.stringify({ error: (err as Error).message }), approvalId],
      );
      throw err;
    }
  }

  async reject(approvalId: string, actor: AgentActor) {
    const [rows] = await getPool().execute<RowDataPacket[]>(
      'SELECT id, requested_by_id FROM agent_pending_actions WHERE id = ? LIMIT 1',
      [approvalId],
    );
    if (!rows[0]) throw new NotFoundError('Không tìm thấy yêu cầu phê duyệt.');
    if (rows[0].requested_by_id && String(rows[0].requested_by_id) !== actor.userId && actor.role !== 'admin') {
      throw new ForbiddenError('Không có quyền từ chối yêu cầu này.');
    }

    await getPool().execute(
      "UPDATE agent_pending_actions SET status = 'REJECTED', resolved_at = NOW() WHERE id = ? AND status = 'PENDING'",
      [approvalId],
    );
    return { approvalId, status: 'REJECTED' };
  }
}
