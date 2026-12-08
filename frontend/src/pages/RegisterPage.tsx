import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SessionUser, useAuth } from '@/app/providers';
import { httpRequest } from '@/lib/http';

export function RegisterPage() {
  const navigate = useNavigate();
  const { setSession, showToast } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await httpRequest<{ user: SessionUser; accessToken: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone: phone || undefined, password }),
      });
      setSession(data.user, data.accessToken);
      showToast(`Tạo tài khoản thành công! Chào ${data.user.name}`);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng ký thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-card">
        <aside className="auth-side" aria-hidden="true">
          <span className="auth-side__shape auth-side__shape--1" />
          <span className="auth-side__shape auth-side__shape--2" />
          <span className="auth-side__shape auth-side__shape--3" />
          <div className="auth-tabs">
            <Link to="/login" className="auth-tab auth-tab--ghost">
              LOGIN
            </Link>
            <Link to="/register" className="auth-tab">
              REGISTER
            </Link>
          </div>
        </aside>

        <div className="auth-form">
          <div className="auth-avatar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20c1.7-3.4 5-5 8-5s6.3 1.6 8 5" />
            </svg>
          </div>
          <h2 className="auth-form__title">REGISTER</h2>

          {error && <div className="auth-alert">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="auth-field">
              <input
                type="text"
                placeholder="Họ và tên"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="auth-field">
              <input
                type="email"
                placeholder="Email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="auth-field">
              <input
                type="tel"
                placeholder="Số điện thoại (tùy chọn)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="auth-field">
              <input
                type="password"
                placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="auth-row">
              <Link to="/login" className="auth-forgot">
                Đã có tài khoản?
              </Link>
              <button type="submit" className="auth-submit" disabled={loading}>
                {loading ? '...' : 'REGISTER'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
