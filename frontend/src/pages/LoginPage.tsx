import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SessionUser, useAuth } from '@/app/providers';
import { httpRequest } from '@/lib/http';

export function LoginPage() {
  const navigate = useNavigate();
  const { setSession, showToast } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await httpRequest<{ user: SessionUser; accessToken: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setSession(data.user, data.accessToken);
      showToast(`Chào mừng ${data.user.name} đến với CozyYarn!`);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-page">
      <svg className="auth-decor auth-decor--1" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="26" fill="#ffd2e2" />
        <path
          d="M10 32 Q32 12 54 32 M10 32 Q32 52 54 32 M20 20 L44 44 M44 20 L20 44"
          stroke="#d97b9d"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="54" cy="32" r="3" fill="#d97b9d" />
      </svg>
      <svg className="auth-decor auth-decor--2" viewBox="0 0 48 48" aria-hidden="true">
        <path
          d="M24 42s-14-8-14-20a10 10 0 0 1 18-6 10 10 0 0 1 18 6c0 12-14 20-14 20z"
          transform="translate(-10 -2)"
          fill="#ff9ec0"
        />
      </svg>
      <svg className="auth-decor auth-decor--3" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="24" fill="#e9c8ff" />
        <path d="M8 32 Q32 10 56 32 M8 32 Q32 54 56 32" stroke="#b586d6" strokeWidth="2" fill="none" />
      </svg>
      <svg className="auth-decor auth-decor--4" viewBox="0 0 48 48" aria-hidden="true">
        <path d="M24 3l5 14h14l-11 9 4 15-12-9-12 9 4-15L5 17h14z" fill="#ffd166" />
      </svg>

      <div className="auth-card">
        <aside className="auth-side" aria-hidden="true">
          <span className="auth-side__shape auth-side__shape--1" />
          <span className="auth-side__shape auth-side__shape--2" />
          <span className="auth-side__shape auth-side__shape--3" />
          <span className="auth-side__shape auth-side__shape--4" />
          <span className="auth-side__shape auth-side__shape--5" />

          <svg className="auth-side__decor auth-side__decor--yarn" viewBox="0 0 64 64">
            <circle cx="32" cy="32" r="26" fill="#ffe4ef" />
            <path
              d="M10 32 Q32 12 54 32 M10 32 Q32 52 54 32 M20 20 L44 44 M44 20 L20 44"
              stroke="#d97b9d"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
          <svg className="auth-side__decor auth-side__decor--star" viewBox="0 0 48 48">
            <path d="M24 3l5 14h14l-11 9 4 15-12-9-12 9 4-15L5 17h14z" fill="#ffe6a8" />
          </svg>

          <div className="auth-tabs">
            <Link to="/login" className="auth-tab">
              LOGIN
            </Link>
            <Link to="/register" className="auth-tab auth-tab--ghost">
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
          <h2 className="auth-form__title">LOGIN</h2>

          {error && <div className="auth-alert">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="auth-field">
              <span className="auth-field__icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M3 7l9 6 9-6" />
                </svg>
              </span>
              <input
                type="email"
                placeholder="Email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="auth-field">
              <span className="auth-field__icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              </span>
              <input
                type="password"
                placeholder="Password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="auth-row">
              <span className="auth-forgot">Demo: khachhang@cozyarn.vn</span>
              <button type="submit" className="auth-submit" disabled={loading}>
                {loading ? '...' : 'LOGIN'}
              </button>
            </div>
          </form>

          <p className="auth-swap">
            Chưa có tài khoản?<Link to="/register">Đăng ký ngay</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
