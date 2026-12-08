import { z } from 'zod';
import { ApprovalService } from '../src/modules/ai-agent/approval/approval.service';
import { AgentRunner } from '../src/modules/ai-agent/core/runner';
import { AgentSseEvent, AgentTool, LlmProvider } from '../src/modules/ai-agent/core/types';
import { ToolRegistry } from '../src/modules/ai-agent/tools/registry';

describe('Custom ReAct AI Agent Harness & HITL Gate (P9)', () => {
  const readExecute = jest.fn().mockResolvedValue([{ name: 'Len Milk Cotton', priceVnd: 35000 }]);
  const writeExecute = jest.fn().mockResolvedValue({ ok: true });

  const testTools: AgentTool<any, any>[] = [
    {
      name: 'search_products',
      description: 'Search products',
      allowedRoles: ['guest', 'user', 'admin'],
      risk: 'read',
      requiresApproval: false,
      inputSchema: z.object({ query: z.string() }),
      jsonParameters: { type: 'object', properties: { query: { type: 'string' } } },
      execute: readExecute,
    },
    {
      name: 'update_product_stock',
      description: 'Admin update stock',
      allowedRoles: ['admin'],
      risk: 'write',
      requiresApproval: true,
      inputSchema: z.object({ productId: z.string(), stockQuantity: z.number() }),
      jsonParameters: { type: 'object', properties: {} },
      preview: (a) => `Set product #${a.productId} stock to ${a.stockQuantity}`,
      execute: writeExecute,
    },
  ];

  const registry = new ToolRegistry(testTools);

  it('executes allowed read tool and returns grounded answer', async () => {
    const llm: LlmProvider = {
      chat: jest
        .fn()
        .mockResolvedValueOnce({
          content: null,
          toolCalls: [{ id: 'c1', name: 'search_products', argumentsJson: '{"query":"milk cotton"}' }],
        })
        .mockResolvedValueOnce({
          content: 'Shop có Len Milk Cotton giá 35.000 ₫.',
          toolCalls: [],
        }),
    };
    const approvals = { createPendingAction: jest.fn() } as unknown as ApprovalService;
    const runner = new AgentRunner(llm, registry, approvals);

    const events: AgentSseEvent[] = [];
    for await (const e of runner.runStream({
      sessionId: 's1',
      message: 'Tìm len milk cotton',
      history: [],
      actor: { role: 'guest', userId: null, userName: null },
    })) {
      events.push(e);
    }

    expect(readExecute).toHaveBeenCalledTimes(1);
    expect(events.some((e) => e.event === 'done' && e.data.reply.includes('35.000 ₫'))).toBe(true);
  });

  it('blocks guest from invoking admin write tool (RBAC)', async () => {
    const llm: LlmProvider = {
      chat: jest
        .fn()
        .mockResolvedValueOnce({
          content: null,
          toolCalls: [{ id: 'c2', name: 'update_product_stock', argumentsJson: '{"productId":"1","stockQuantity":0}' }],
        })
        .mockResolvedValueOnce({ content: 'Không có quyền.', toolCalls: [] }),
    };
    const approvals = { createPendingAction: jest.fn() } as unknown as ApprovalService;
    const runner = new AgentRunner(llm, registry, approvals);

    const events: AgentSseEvent[] = [];
    for await (const e of runner.runStream({
      sessionId: 's2',
      message: 'Sửa tồn kho về 0',
      history: [],
      actor: { role: 'guest', userId: null, userName: null },
    })) {
      events.push(e);
    }

    expect(writeExecute).not.toHaveBeenCalled();
    expect(approvals.createPendingAction).not.toHaveBeenCalled();
    expect(events.some((e) => e.event === 'tool_result' && e.data.ok === false)).toBe(true);
  });

  it('intercepts admin write tool into HITL approval_required without direct execution', async () => {
    const llm: LlmProvider = {
      chat: jest.fn().mockResolvedValueOnce({
        content: null,
        toolCalls: [{ id: 'c3', name: 'update_product_stock', argumentsJson: '{"productId":"1","stockQuantity":50}' }],
      }),
    };
    const approvals = {
      createPendingAction: jest.fn().mockResolvedValue({
        approvalId: 'apr_test_1',
        toolName: 'update_product_stock',
        previewText: 'Set product #1 stock to 50',
        expiresAt: new Date(Date.now() + 600_000).toISOString(),
      }),
    } as unknown as ApprovalService;
    const runner = new AgentRunner(llm, registry, approvals);

    const events: AgentSseEvent[] = [];
    for await (const e of runner.runStream({
      sessionId: 's3',
      message: 'Cập nhật tồn kho SP 1 lên 50',
      history: [],
      actor: { role: 'admin', userId: '1', userName: 'Admin' },
    })) {
      events.push(e);
    }

    expect(writeExecute).not.toHaveBeenCalled();
    expect(approvals.createPendingAction).toHaveBeenCalledTimes(1);
    expect(events.some((e) => e.event === 'approval_required' && e.data.approvalId === 'apr_test_1')).toBe(true);
  });
});
