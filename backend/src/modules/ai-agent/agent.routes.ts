import crypto from 'crypto';
import { Request, Response, Router } from 'express';
import jwt from 'jsonwebtoken';
import { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { env } from '../../config/env';
import { getPool } from '../../database/pool';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { ApprovalService } from './approval/approval.service';
import { AgentRunner } from './core/runner';
import { AgentActor } from './core/types';
import { AgentMemoryService } from './memory/memory.service';
import { AzureOpenAiProvider } from './providers/azure';
import { ToolRegistry } from './tools/registry';

const ChatStreamSchema = z.object({
  sessionId: z.string().max(64).optional(),
  message: z.string().trim().min(1).max(4000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      }),
    )
    .max(20)
    .default([]),
});

async function resolveOptionalActor(req: Request): Promise<AgentActor> {
  const header = req.header('authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return { role: 'guest', userId: null, userName: null };
  }
  try {
    const payload = jwt.verify(match[1].trim(), env.JWT_ACCESS_SECRET) as { sub: string };
    const [rows] = await getPool().execute<RowDataPacket[]>(
      'SELECT id, name, role, status FROM users WHERE id = ? LIMIT 1',
      [payload.sub],
    );
    const u = rows[0];
    if (!u || u.status !== 'active') {
      return { role: 'guest', userId: null, userName: null };
    }
    return {
      role: u.role === 'admin' ? 'admin' : 'user',
      userId: String(u.id),
      userName: String(u.name),
    };
  } catch {
    return { role: 'guest', userId: null, userName: null };
  }
}

export function createAgentRouter(): Router {
  const router = Router();
  const registry = new ToolRegistry();
  const approvals = new ApprovalService(registry);
  const memory = new AgentMemoryService();
  const runner = new AgentRunner(new AzureOpenAiProvider(), registry, approvals);

  router.get('/sessions', requireAuth, async (req, res, next) => {
    try {
      const actor: AgentActor = {
        role: req.user!.role === 'admin' ? 'admin' : 'user',
        userId: req.user!.id,
        userName: req.user!.name,
      };
      res.json(await memory.listSessions(actor));
    } catch (err) {
      next(err);
    }
  });

  router.get('/sessions/:id/messages', requireAuth, async (req, res, next) => {
    try {
      const actor: AgentActor = {
        role: req.user!.role === 'admin' ? 'admin' : 'user',
        userId: req.user!.id,
        userName: req.user!.name,
      };
      res.json(await memory.getMessages(String(req.params.id), actor));
    } catch (err) {
      next(err);
    }
  });

  router.post('/chat/stream', validate({ body: ChatStreamSchema }), async (req: Request, res: Response) => {
    const actor = await resolveOptionalActor(req);
    const body = req.body as z.infer<typeof ChatStreamSchema>;
    const sessionId = body.sessionId || `sess_${crypto.randomBytes(10).toString('hex')}`;

    // Persist session & user message (best-effort if DB unavailable)
    await getPool()
      .execute(
        `INSERT INTO agent_sessions (id, user_id, role) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE updated_at = NOW()`,
        [sessionId, actor.userId, actor.role],
      )
      .catch(() => undefined);

    await getPool()
      .execute(
        'INSERT INTO agent_messages (session_id, role, content) VALUES (?, ?, ?)',
        [sessionId, 'user', body.message],
      )
      .catch(() => undefined);

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    let finalReply = '';
    let finalTraceId = '';

    for await (const evt of runner.runStream({
      sessionId,
      message: body.message,
      history: body.history,
      actor,
    })) {
      if (evt.event === 'done') {
        finalReply = evt.data.reply;
        finalTraceId = evt.data.traceId;
      }
      res.write(`event: ${evt.event}\ndata: ${JSON.stringify(evt.data)}\n\n`);
    }

    if (finalReply) {
      await getPool()
        .execute(
          'INSERT INTO agent_messages (session_id, role, content, trace_id) VALUES (?, ?, ?, ?)',
          [sessionId, 'assistant', finalReply, finalTraceId || null],
        )
        .catch(() => undefined);
    }

    res.end();
  });

  router.post('/approvals/:id/approve', requireAuth, async (req, res, next) => {
    try {
      const actor: AgentActor = {
        role: req.user!.role === 'admin' ? 'admin' : 'user',
        userId: req.user!.id,
        userName: req.user!.name,
      };
      res.json(await approvals.approve(String(req.params.id), actor));
    } catch (err) {
      next(err);
    }
  });

  router.post('/approvals/:id/reject', requireAuth, async (req, res, next) => {
    try {
      const actor: AgentActor = {
        role: req.user!.role === 'admin' ? 'admin' : 'user',
        userId: req.user!.id,
        userName: req.user!.name,
      };
      res.json(await approvals.reject(String(req.params.id), actor));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
