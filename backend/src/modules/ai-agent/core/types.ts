import { ZodSchema } from 'zod';

export type AgentRole = 'guest' | 'user' | 'admin';

export interface AgentActor {
  role: AgentRole;
  userId: string | null;
  userName: string | null;
}

export interface AgentTool<TInput = unknown, TOutput = unknown> {
  name: string;
  description: string;
  allowedRoles: AgentRole[];
  risk: 'read' | 'write';
  requiresApproval: boolean;
  inputSchema: ZodSchema<TInput>;
  jsonParameters: Record<string, unknown>;
  preview?: (args: TInput) => string;
  execute: (args: TInput, actor: AgentActor) => Promise<TOutput>;
}

export interface LlmMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | null;
  tool_call_id?: string;
  tool_calls?: Array<{
    id: string;
    type: 'function';
    function: { name: string; arguments: string };
  }>;
}

export interface LlmToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

export interface LlmResponse {
  content: string | null;
  toolCalls: Array<{
    id: string;
    name: string;
    argumentsJson: string;
  }>;
  usage?: {
    promptTokens: number;
    completionTokens: number;
  };
}

export interface LlmProvider {
  chat(messages: LlmMessage[], tools: LlmToolDefinition[]): Promise<LlmResponse>;
}

export type AgentSseEvent =
  | { event: 'status'; data: { step: string; text: string } }
  | { event: 'tool_start'; data: { tool: string } }
  | { event: 'tool_result'; data: { tool: string; ok: boolean } }
  | {
      event: 'approval_required';
      data: { approvalId: string; tool: string; preview: string; expiresAt: string };
    }
  | { event: 'token'; data: { text: string } }
  | { event: 'done'; data: { reply: string; toolsUsed: string[]; traceId: string } }
  | { event: 'error'; data: { message: string } };
