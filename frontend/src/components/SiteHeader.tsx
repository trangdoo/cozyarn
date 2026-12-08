import { useQuery } from '@tanstack/react-query';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { type SupportedLocale } from '@cozyarn/contracts';
import { useAuth, useTheme } from '@/app/providers';
import { I18N_MESSAGES } from '@/i18n/messages';
import { httpRequest } from '@/lib/http';
import { SITE_CONFIG } from '@/lib/site-config';

export function SiteHeader() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, toast } = useAuth();
  const { theme, cycleTheme } = useTheme();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [locale, setLocale] = useState<SupportedLocale>('vi');
  const [currency, setCurrency] = useState('VND');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const t = I18N_MESSAGES[locale] ?? I18N_MESSAGES.vi;

  const isHome = location.pathname === '/';

  const cartQuery = useQuery({
    queryKey: ['cart', user?.id],
    queryFn: () => httpRequest<{ totalItems: number }>('/cart'),
    enabled: Boolean(user),
  });
  const cartCount = cartQuery.data?.totalItems ?? 0;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
  }, [searchOpen]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  const handleLogout = async () => {
    setDropdownOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <>
      <header className={`site-header${scrolled ? ' hdr--scrolled' : ''}`}>
        <div className="site-header__inner">
          <div className="top-nav">
            <Link to="/" className="brand-wrap">
              <img
                className="brand-avatar"
                src={SITE_CONFIG.avatar}
                alt={SITE_CONFIG.siteName}
              />
              <span className="brand">{SITE_CONFIG.siteName}</span>
            </Link>

            <nav className="menu">
              <Link to="/" className={isHome ? 'active' : ''}>
                {t.nav.home}
              </Link>
              <Link to="/shop" className={location.pathname.startsWith('/shop') ? 'active' : ''}>
                {t.nav.shop}
              </Link>
              <Link to="/blog" className={location.pathname.startsWith('/blog') ? 'active' : ''}>
                {t.nav.blog}
              </Link>
              <Link to="/about" className={location.pathname === '/about' ? 'active' : ''}>
                {t.nav.about}
              </Link>
              <a href="/#contact">{t.nav.contact}</a>
            </nav>

            <div className="header-actions">
              <div className="locale-switch">
                <label className="locale-switch__field">
                  <svg className="locale-switch__icon" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
                  </svg>
                  <select
                    value={locale}
                    onChange={(e) => setLocale(e.target.value as SupportedLocale)}
                    className="locale-switch__select"
                    aria-label="Ngôn ngữ"
                  >
                    <option value="vi">VI</option>
                    <option value="en">EN</option>
                    <option value="ja">JP</option>
                    <option value="ko">KR</option>
                    <option value="th">TH</option>
                    <option value="zh">CN</option>
                  </select>
                </label>
                <label className="locale-switch__field">
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="locale-switch__select locale-switch__select--currency"
                    aria-label="Tiền tệ"
                  >
                    <option value="VND">VND</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="JPY">JPY</option>
                  </select>
                </label>
              </div>

              <button
                type="button"
                className="action-pill"
                onClick={cycleTheme}
                title="Đổi giao diện (Cozy / Mint / Night)"
              >
                <span style={{ textTransform: 'capitalize' }}>{theme}</span>
              </button>

              <button
                type="button"
                className="action-pill"
                onClick={() => setSearchOpen((o) => !o)}
                aria-label="Tìm kiếm"
              >
                <svg className="action-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <line x1="16.65" y1="16.65" x2="21" y2="21" />
                </svg>
                <span>Tìm kiếm</span>
              </button>

              {user ? (
                <div className={`action-menu${dropdownOpen ? ' is-open' : ''}`}>
                  <button
                    type="button"
                    className="action-pill"
                    onClick={() => setDropdownOpen((o) => !o)}
                  >
                    <svg className="action-icon" viewBox="0 0 24 24" aria-hidden="true">
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 20c1.7-3.4 5-5 8-5s6.3 1.6 8 5" />
                    </svg>
                    <span>{user.name.slice(0, 12)}</span>
                    <svg className="action-caret" viewBox="0 0 12 12" aria-hidden="true">
                      <path
                        d="M3 5l3 3 3-3"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                  <div className="action-dropdown">
                    {user.role === 'admin' && (
                      <Link
                        to="/admin"
                        className="action-dropdown__item"
                        onClick={() => setDropdownOpen(false)}
                      >
                        Quản trị Admin
                      </Link>
                    )}
                    <Link
                      to="/don-hang"
                      className="action-dropdown__item"
                      onClick={() => setDropdownOpen(false)}
                    >
                      Đơn hàng của tôi
                    </Link>
                    <Link
                      to="/tin-nhan"
                      className="action-dropdown__item"
                      onClick={() => setDropdownOpen(false)}
                    >
                      Tin nhắn hỗ trợ
                    </Link>
                    <button
                      type="button"
                      className="action-dropdown__item action-dropdown__item--danger"
                      onClick={handleLogout}
                    >
                      Đăng xuất
                    </button>
                  </div>
                </div>
              ) : (
                <Link to="/login" className="action-pill">
                  <svg className="action-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 20c1.7-3.4 5-5 8-5s6.3 1.6 8 5" />
                  </svg>
                  <span>Đăng nhập</span>
                </Link>
              )}

              <Link to="/gio-hang" className="action-pill" aria-label="Giỏ hàng">
                <svg className="action-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="9" cy="20" r="1.5" />
                  <circle cx="18" cy="20" r="1.5" />
                  <path d="M3 4h2.5l2.2 11h10.8l2-8H6.5" />
                </svg>
                <span>Giỏ hàng</span>
                {cartCount > 0 && (
                  <span className="cart-badge">{cartCount > 99 ? '99+' : cartCount}</span>
                )}
              </Link>
            </div>
          </div>

          <div className={`search-panel${searchOpen ? ' is-open' : ''}`}>
            <form onSubmit={handleSearch} className="search-panel__form">
              <svg
                className="search-panel__icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="7" />
                <line x1="16.65" y1="16.65" x2="21" y2="21" />
              </svg>
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm len milk cotton, kim móc, bộ kit DIY..."
                autoComplete="off"
              />
              <button type="submit" className="search-panel__submit">
                Tìm kiếm
              </button>
              <button
                type="button"
                className="search-panel__close"
                onClick={() => setSearchOpen(false)}
                aria-label="Đóng"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </form>
          </div>
        </div>
      </header>

      {toast && (
        <div className="cart-toast" role="status">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <circle cx="12" cy="12" r="10" />
            <path d="M8 12l3 3 5-6" />
          </svg>
          <span>{toast}</span>
        </div>
      )}
    </>
  );
}
