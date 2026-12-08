import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '@/lib/site-config';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <svg className="ft-wave" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true">
        <path
          d="M0,40 C240,0 480,70 720,40 C960,10 1200,60 1440,30 L1440,0 L0,0 Z"
          fill="#fff"
        />
      </svg>

      <div className="ft-deco ft-deco--1" aria-hidden="true" />
      <div className="ft-deco ft-deco--2" aria-hidden="true" />
      <div className="ft-deco ft-deco--3" aria-hidden="true" />

      <div className="ft-inner">
        <div className="ft-grid">
          <div className="ft-col ft-col--brand">
            <Link to="/" className="ft-brand">
              <img src={SITE_CONFIG.logo} alt={SITE_CONFIG.siteName} className="ft-brand__logo" />
              <span className="ft-brand__text">
                <span className="ft-brand__name">{SITE_CONFIG.siteName}</span>
                <span className="ft-brand__tag">{SITE_CONFIG.tagline}</span>
              </span>
            </Link>
            <p className="ft-about">{SITE_CONFIG.footerAbout}</p>
            <ul className="ft-meta">
              <li>
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 2C8.1 2 5 5.1 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.9-3.1-7-7-7Z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <circle cx="12" cy="9" r="2.5" stroke="currentColor" strokeWidth="1.8" />
                </svg>
                {SITE_CONFIG.contact.address}
              </li>
              <li>
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="M6.6 10.8a15.4 15.4 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.5 11.5 0 0 0 3.6.6 1 1 0 0 1 1 1V18a1 1 0 0 1-1 1A17 17 0 0 1 3 5a1 1 0 0 1 1-1h2.5a1 1 0 0 1 1 1c0 1.25.2 2.45.6 3.6a1 1 0 0 1-.25 1L6.6 10.8Z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                </svg>
                {SITE_CONFIG.contact.phone}
              </li>
              <li>
                <svg viewBox="0 0 24 24" fill="none">
                  <rect
                    x="2"
                    y="5"
                    width="20"
                    height="14"
                    rx="3"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M2 8 L12 14 L22 8"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
                {SITE_CONFIG.contact.email}
              </li>
            </ul>
            <div className="ft-social">
              <a
                href={SITE_CONFIG.social.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="ft-soc ft-soc--fb"
              >
                <svg viewBox="0 0 24 24">
                  <path
                    d="M17 4h-3a5 5 0 0 0-5 5v3H6v4h3v8h4v-8h3l1-4h-4V9a1 1 0 0 1 1-1h3V4z"
                    fill="currentColor"
                  />
                </svg>
              </a>
              <a
                href={SITE_CONFIG.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="ft-soc ft-soc--ig"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <rect x="2" y="2" width="20" height="20" rx="5" />
                  <circle cx="12" cy="12" r="4.5" />
                  <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href={SITE_CONFIG.social.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok"
                className="ft-soc ft-soc--tt"
              >
                <svg viewBox="0 0 24 24">
                  <path
                    d="M19.6 8.2a4.8 4.8 0 0 1-4.6-4.2H12v10.5a2.4 2.4 0 1 1-1.7-2.3V9.4A5.4 5.4 0 1 0 15 14.4V9.9a7.7 7.7 0 0 0 4.6 1.5V8.6z"
                    fill="currentColor"
                  />
                </svg>
              </a>
            </div>
          </div>

          <div className="ft-col">
            <h3 className="ft-title">Danh mục</h3>
            <ul className="ft-links">
              <li><Link to="/shop?category=len-soi">Len sợi các loại</Link></li>
              <li><Link to="/shop?category=kim-moc">Kim &amp; Móc</Link></li>
              <li><Link to="/shop?category=kit-diy">Bộ Kit DIY</Link></li>
              <li><Link to="/shop?category=phu-kien">Phụ kiện handmade</Link></li>
              <li><Link to="/shop">Tất cả sản phẩm</Link></li>
            </ul>
          </div>

          <div className="ft-col">
            <h3 className="ft-title">Chính sách</h3>
            <ul className="ft-links">
              <li><Link to="/chinh-sach/doi-tra">Chính sách đổi trả</Link></li>
              <li><Link to="/chinh-sach/van-chuyen">Chính sách vận chuyển</Link></li>
              <li><Link to="/about">Về CozyYarn</Link></li>
              <li><Link to="/blog">Blog hướng dẫn</Link></li>
            </ul>
          </div>

          <div className="ft-col">
            <h3 className="ft-title">Giờ mở cửa</h3>
            <ul className="ft-hours">
              {SITE_CONFIG.hours.map((h) => (
                <li key={h.label}>
                  <span>{h.label}</span>
                  <strong>{h.time}</strong>
                </li>
              ))}
            </ul>
            <div className="ft-badges">
              <div className="ft-badge">
                <span className="ft-badge__icon ft-badge__icon--pink">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 2l2.5 6.5L21 10l-5 4.5L17.5 22 12 18 6.5 22 8 14.5 3 10l6.5-1.5L12 2z"
                      fill="currentColor"
                    />
                  </svg>
                </span>
                <span className="ft-badge__body">
                  <strong>100% Chính hãng</strong>
                  <small>Len chọn lọc an toàn</small>
                </span>
              </div>
              <div className="ft-badge">
                <span className="ft-badge__icon ft-badge__icon--rose">
                  <svg viewBox="0 0 24 24" fill="none">
                    <rect x="3" y="7" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.8" />
                    <path d="M17 11h3l1 3v3h-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="7" cy="18" r="2" stroke="currentColor" strokeWidth="1.8" />
                    <circle cx="17" cy="18" r="2" stroke="currentColor" strokeWidth="1.8" />
                  </svg>
                </span>
                <span className="ft-badge__body">
                  <strong>Giao hàng nhanh</strong>
                  <small>Freeship đơn từ 500K</small>
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="ft-bottom">
          <p className="ft-copy">
            © {new Date().getFullYear()} <strong>{SITE_CONFIG.siteName}</strong>.{' '}
            <span className="ft-heart">♥</span> Made with warmth &amp; pastel yarn.
          </p>
          <div className="ft-bottom__links">
            <Link to="/chinh-sach/doi-tra">Đổi trả</Link>
            <Link to="/chinh-sach/van-chuyen">Vận chuyển</Link>
            <Link to="/shop">Cửa hàng</Link>
          </div>
          <div className="ft-pay" aria-label="Thanh toán">
            <span className="ft-pay__label">Thanh toán</span>
            <span className="ft-pay__chip">VISA</span>
            <span className="ft-pay__chip ft-pay__chip--mc">MC</span>
            <span className="ft-pay__chip ft-pay__chip--momo">MoMo</span>
            <span className="ft-pay__chip ft-pay__chip--cod">COD</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
