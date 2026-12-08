import { FormEvent, useState } from 'react';
import { getAccessToken, httpRequest } from '@/lib/http';

interface PendingApproval {
  approvalId: string;
  tool: string;
  preview: string;
  resolved?: 'approved' | 'rejected';
}

interface ChatItem {
  role: 'user' | 'assistant';
  content: string;
  approval?: PendingApproval;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export function AgentWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [messages, setMessages] = useState<ChatItem[]>([
    { role: 'assistant', content: 'Xin chào! Mình là CozyYarn Assistant. Mình có thể tư vấn len sợi, tra cứu đơn hàng hoặc hỗ trợ quản trị!' },
  ]);

  const sendMessage = async (e: FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setInput('');
    setLoading(true);
    setStatusText('Đang kết nối trợ lý…');

    try {
      const token = getAccessToken();
      const res = await fetch(`${API_BASE}/agent/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ message: text, history }),
      });

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let replyAcc = '';
      let pendingApproval: PendingApproval | undefined;

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split('\n\n');
          buffer = blocks.pop() || '';

          for (const block of blocks) {
            const eventMatch = block.match(/^event:\s*(.+)$/m);
            const dataMatch = block.match(/^data:\s*(.+)$/m);
            if (!eventMatch || !dataMatch) continue;
            const evt = eventMatch[1].trim();
            const payload = JSON.parse(dataMatch[1]);

            if (evt === 'status') setStatusText(payload.text || '');
            else if (evt === 'token') replyAcc += payload.text || '';
            else if (evt === 'approval_required') {
              pendingApproval = {
                approvalId: payload.approvalId,
                tool: payload.tool,
                preview: payload.preview,
              };
            } else if (evt === 'done' && !replyAcc) {
              replyAcc = payload.reply || '';
            }
          }
        }
      }

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: replyAcc || 'Đã xử lý xong.', approval: pendingApproval },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Trợ lý AI tạm thời không khả dụng. Bạn vẫn có thể mua sắm bình thường!' },
      ]);
    } finally {
      setLoading(false);
      setStatusText('');
    }
  };

  const resolveApproval = async (idx: number, approvalId: string, action: 'approve' | 'reject') => {
    try {
      await httpRequest(`/agent/approvals/${approvalId}/${action}`, { method: 'POST' });
      setMessages((prev) =>
        prev.map((m, i) =>
          i === idx && m.approval
            ? { ...m, approval: { ...m.approval, resolved: action === 'approve' ? 'approved' : 'rejected' } }
            : m,
        ),
      );
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `Không thể xử lý phê duyệt: ${(err as Error).message}` },
      ]);
    }
  };

  return (
    <div style={{ position: 'fixed', right: 22, bottom: 22, zIndex: 200 }}>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="cart-btn cart-btn--primary"
          style={{ borderRadius: 999, padding: '12px 20px', boxShadow: '0 8px 24px rgba(224,88,141,0.35)' }}
        >
          🧶 Trợ lý AI
        </button>
      ) : (
        <div
          style={{
            width: 360,
            maxWidth: 'calc(100vw - 32px)',
            height: 490,
            background: '#fff',
            border: '1px solid #f5d6e3',
            borderRadius: 22,
            boxShadow: '0 16px 48px rgba(127,78,99,0.22)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              background: 'linear-gradient(135deg, #f39ebc, #e06a99)',
              color: '#fff',
              padding: '12px 16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontWeight: 700,
            }}
          >
            <span>🧶 CozyYarn Assistant (ReAct)</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{ border: 'none', background: 'transparent', color: '#fff', cursor: 'pointer', fontSize: 16 }}
            >
              ✕
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {messages.map((m, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  background: m.role === 'user' ? '#fde4ee' : '#fff7fb',
                  border: '1px solid #f5d6e3',
                  borderRadius: 14,
                  padding: '9px 12px',
                  maxWidth: '86%',
                  fontSize: 13,
                  lineHeight: 1.5,
                }}
              >
                <div>{m.content}</div>
                {m.approval && (
                  <div
                    style={{
                      marginTop: 8,
                      padding: 10,
                      borderRadius: 10,
                      background: '#fff',
                      border: '1px dashed #e06a99',
                    }}
                  >
                    <strong style={{ fontSize: 12 }}>Yêu cầu phê duyệt ({m.approval.tool}):</strong>
                    <p style={{ margin: '4px 0 8px', fontSize: 12 }}>{m.approval.preview}</p>
                    {m.approval.resolved ? (
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#2d8a6e' }}>
                        {m.approval.resolved === 'approved' ? '✓ Đã phê duyệt & thực thi' : '✕ Đã từ chối'}
                      </span>
                    ) : (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="cart-btn cart-btn--primary"
                          style={{ padding: '4px 12px', fontSize: 12 }}
                          onClick={() => resolveApproval(idx, m.approval!.approvalId, 'approve')}
                        >
                          Xác nhận
                        </button>
                        <button
                          type="button"
                          className="cart-btn cart-btn--ghost"
                          style={{ padding: '4px 12px', fontSize: 12 }}
                          onClick={() => resolveApproval(idx, m.approval!.approvalId, 'reject')}
                        >
                          Từ chối
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
            {statusText && <div style={{ fontSize: 11, color: '#9e7588' }}>{statusText}</div>}
          </div>

          <form onSubmit={sendMessage} style={{ display: 'flex', gap: 8, padding: 10, borderTop: '1px solid #f5d6e3' }}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi về len sợi, đơn hàng..."
              className="cf-input"
              style={{ flex: 1, padding: '8px 12px', fontSize: 13 }}
            />
            <button type="submit" disabled={loading} className="cart-btn cart-btn--primary" style={{ padding: '8px 14px' }}>
              Gửi
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
