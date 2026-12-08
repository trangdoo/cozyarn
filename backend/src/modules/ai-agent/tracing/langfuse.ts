import { logger } from '../../../shared/logger';

export interface AgentTracePayload {
  traceId: string;
  sessionId: string;
  role: string;
  toolsUsed: string[];
  durationMs: number;
  status: 'ok' | 'approval_pending' | 'error';
  promptTokens?: number;
  completionTokens?: number;
}

export async function recordAgentTrace(payload: AgentTracePayload): Promise<void> {
  // Always emit structured log without secrets/PII
  logger.info('AI_AGENT_TRACE', payload as unknown as Record<string, unknown>);

  const pubKey = process.env.LANGFUSE_PUBLIC_KEY;
  const secKey = process.env.LANGFUSE_SECRET_KEY;
  const baseUrl = (process.env.LANGFUSE_BASE_URL || 'https://cloud.langfuse.com').replace(/\/+$/, '');
  if (!pubKey || !secKey) return;

  try {
    const auth = Buffer.from(`${pubKey}:${secKey}`).toString('base64');
    await fetch(`${baseUrl}/api/public/ingestion`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify({
        batch: [
          {
            id: payload.traceId,
            type: 'trace-create',
            timestamp: new Date().toISOString(),
            body: {
              id: payload.traceId,
              name: 'cozyarn-agent-run',
              sessionId: payload.sessionId,
              metadata: {
                role: payload.role,
                toolsUsed: payload.toolsUsed,
                durationMs: payload.durationMs,
                status: payload.status,
              },
            },
          },
        ],
      }),
    });
  } catch {
    // Trace failure must NEVER break agent run or shop
  }
}
