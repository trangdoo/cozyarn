import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useAuth } from '@/app/providers';
import { getAccessToken, httpRequest } from '@/lib/http';

interface ChatMessage {
  id: string;
  threadId: string;
  senderName: string;
  senderType: string;
  content: string;
  createdAt: string;
}

export function ChatPage() {
  const { user } = useAuth();
  const [threadId, setThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');

  useEffect(() => {
    if (!user) return;
    let active = true;

    const init = async () => {
      const thread = await httpRequest<{ id: string }>('/threads/support', { method: 'POST' });
      if (!active) return;
      setThreadId(thread.id);
      const history = await httpRequest<ChatMessage[]>(`/threads/${thread.id}/messages`);
      if (active) setMessages(history);

      const wsUrl = import.meta.env.VITE_WS_URL || window.location.origin;
      const socket = io(wsUrl, { auth: { token: getAccessToken() } });

      socket.on('connect', () => {
        socket.emit('thread:join', thread.id);
      });

      socket.on('chat:message', (msg: ChatMessage) => {
        if (msg.threadId !== thread.id) return;
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      });

      return () => {
        socket.disconnect();
      };
    };

    let cleanup: (() => void) | undefined;
    void init().then((fn) => {
      cleanup = fn;
    });
    return () => {
      active = false;
      cleanup?.();
    };
  }, [user]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!threadId || !text.trim()) return;
    const msg = await httpRequest<ChatMessage>(`/threads/${threadId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content: text.trim() }),
    });
    setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
    setText('');
  };

  if (!user) {
    return (
      <section style={{ maxWidth: 680, margin: '64px auto', padding: '0 24px', textAlign: 'center' }}>
        <Link to="/login" className="cart-btn cart-btn--primary">
          Đăng nhập để nhắn tin với CozyYarn
        </Link>
      </section>
    );
  }

  return (
    <section style={{ maxWidth: 820, margin: '36px auto 72px', padding: '0 24px' }}>
      <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 16 }}>Tin nhắn với CozyYarn (Realtime)</h1>
      <div
        style={{
          background: '#fff',
          border: '1px solid #f5d6e3',
          borderRadius: 24,
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          height: 480,
        }}
      >
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {messages.length === 0 && (
            <p style={{ color: '#9e7588', textAlign: 'center', marginTop: 40 }}>
              Hãy gửi tin nhắn đầu tiên để được CozyYarn tư vấn nhé!
            </p>
          )}
          {messages.map((m) => (
            <div
              key={m.id}
              style={{
                alignSelf: m.senderType === 'user' ? 'flex-end' : 'flex-start',
                background: m.senderType === 'user' ? '#fde4ee' : '#f7f2f5',
                borderRadius: 16,
                padding: '10px 14px',
                maxWidth: '75%',
                fontSize: 14,
              }}
            >
              <strong style={{ display: 'block', fontSize: 11, color: '#9e7588', marginBottom: 3 }}>
                {m.senderName}
              </strong>
              {m.content}
            </div>
          ))}
        </div>
        <form onSubmit={send} style={{ display: 'flex', gap: 10, marginTop: 14 }}>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Nhập tin nhắn..."
            className="cf-input"
            style={{ flex: 1 }}
          />
          <button type="submit" className="cart-btn cart-btn--primary">
            Gửi
          </button>
        </form>
      </div>
    </section>
  );
}
