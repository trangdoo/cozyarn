import { useQuery } from '@tanstack/react-query';
import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatVnd } from '@cozyarn/contracts';
import { httpRequest } from '@/lib/http';
import { SITE_CONFIG } from '@/lib/site-config';

interface ProductDto {
  id: string;
  name: string;
  slug: string;
  shortDesc: string | null;
  price: number;
  oldPrice: number | null;
  stockQuantity: number;
  unit: string;
  tag: string | null;
  thumbnail: string | null;
  category: { id: string; name: string; slug: string } | null;
}

const FALLBACK_IMAGES = ['/images/1.jpg', '/images/2.jpg', '/images/3.jpg', '/images/4.jpg', '/images/5.jpg', '/images/6.jpg'];

export function HomePage() {
  const [slideIdx, setSlideIdx] = useState(0);
  const [activeTab, setActiveTab] = useState<string>('all');
  const [contactSent, setContactSent] = useState(false);

  const slides = SITE_CONFIG.carousel;

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((i) => (i + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const productsQuery = useQuery({
    queryKey: ['catalog', 'home-featured'],
    queryFn: () => httpRequest<{ items: ProductDto[] }>('/catalog/products?limit=12'),
  });

  const allProducts = productsQuery.data?.items ?? [];
  const filteredProducts =
    activeTab === 'all'
      ? allProducts
      : allProducts.filter((p) => {
          const slug = p.category?.slug || '';
          if (activeTab === 'yarn') return slug === 'len-soi';
          if (activeTab === 'tools') return slug === 'kim-moc';
          if (activeTab === 'kits') return slug === 'kit-diy' || slug === 'starter-kit';
          return true;
        });

  const handleContact = (e: FormEvent) => {
    e.preventDefault();
    setContactSent(true);
  };

  return (
    <>
      {/* 1. Home Carousel — exact clone of home/index.blade.php */}
      <section className="home-carousel" id="home">
        <div className="carousel-viewport">
          <button
            type="button"
            className="carousel-nav prev"
            aria-label="Previous slide"
            onClick={() => setSlideIdx((i) => (i - 1 + slides.length) % slides.length)}
          >
            ‹
          </button>

          <div
            className="carousel-track"
            style={{
              display: 'flex',
              transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
              transform: `translateX(-${slideIdx * 100}%)`,
            }}
          >
            {slides.map((slide) => (
              <article
                key={slide.title}
                className="slide-card"
                style={{ minWidth: '100%', flexShrink: 0 }}
              >
                <div className={`slide-bg ${slide.tone}`}>
                  <img src={slide.image} alt={slide.title} className="slide-img" />
                </div>
                <div className="card-content">
                  {slide.small && <small>{slide.small}</small>}
                  <h2>{slide.title}</h2>
                  <p>{slide.desc}</p>
                  <Link className="btn-main" to={slide.btnUrl}>
                    {slide.btnText}
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <button
            type="button"
            className="carousel-nav next"
            aria-label="Next slide"
            onClick={() => setSlideIdx((i) => (i + 1) % slides.length)}
          >
            ›
          </button>
        </div>

        <div className="carousel-dots">
          {slides.map((s, idx) => (
            <button
              key={s.title}
              type="button"
              className={`carousel-dot${idx === slideIdx ? ' active' : ''}`}
              aria-label={`Slide ${idx + 1}`}
              onClick={() => setSlideIdx(idx)}
            />
          ))}
        </div>
      </section>

      {/* 2. Tagline Banner with Yarn Icons & Sparkles */}
      <div className="tagline-wrap is-visible">
        <div className="tagline-glow" />

        <div className="tagline-deco tagline-deco--left" aria-hidden="true">
          <svg className="yarn-icon" viewBox="0 0 64 64" fill="none">
            <circle cx="32" cy="32" r="26" stroke="currentColor" strokeWidth="2.5" />
            <path d="M10 24 Q32 10 54 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M7 36 Q32 20 57 36" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M10 46 Q32 32 54 46" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx="32" cy="32" r="5" fill="currentColor" opacity="0.25" />
          </svg>
        </div>

        <div className="tagline-center">
          <div className="tagline-ornament" aria-hidden="true">
            <span className="ornament-line" />
            <svg className="ornament-diamond" viewBox="0 0 20 20">
              <path d="M10 2 L18 10 L10 18 L2 10 Z" fill="currentColor" />
            </svg>
            <span className="ornament-line" />
          </div>
          <p className="tagline-sub">{SITE_CONFIG.homeTagline.sub}</p>
          <p className="shop-tagline" style={{ whiteSpace: 'pre-line' }}>
            {SITE_CONFIG.homeTagline.body}
          </p>
        </div>

        <div className="tagline-deco tagline-deco--right" aria-hidden="true">
          <svg className="yarn-icon" viewBox="0 0 64 64" fill="none">
            <circle cx="32" cy="32" r="26" stroke="currentColor" strokeWidth="2.5" />
            <path d="M10 24 Q32 10 54 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M7 36 Q32 20 57 36" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M10 46 Q32 32 54 46" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx="32" cy="32" r="5" fill="currentColor" opacity="0.25" />
          </svg>
        </div>

        <span className="sparkle sparkle--1" aria-hidden="true" />
        <span className="sparkle sparkle--2" aria-hidden="true" />
        <span className="sparkle sparkle--3" aria-hidden="true" />
      </div>

      {/* 3. Bestseller Section */}
      <section className="bestseller">
        <div className="bestseller__inner">
          <div className="bestseller__header">
            <div className="bs-tabs" role="tablist">
              {[
                { key: 'all', label: 'Tất cả' },
                { key: 'yarn', label: 'Len sợi' },
                { key: 'tools', label: 'Kim & móc' },
                { key: 'kits', label: 'Starter Kit' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  className={`bs-tab${activeTab === t.key ? ' active' : ''}`}
                  onClick={() => setActiveTab(t.key)}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <span className="bs-badge">Sản phẩm bán chạy</span>
          </div>

          <div className="bs-grid">
            {productsQuery.isPending && (
              <p style={{ padding: '32px', gridColumn: '1 / -1', textAlign: 'center' }}>
                Đang tải sản phẩm CozyYarn...
              </p>
            )}
            {!productsQuery.isPending && filteredProducts.length === 0 && (
              <p style={{ padding: '32px', gridColumn: '1 / -1', textAlign: 'center' }}>
                Chưa có sản phẩm trong nhóm này. Hãy chạy <code>npm run db:seed</code> để nạp dữ liệu mẫu.
              </p>
            )}
            {filteredProducts.map((p, idx) => (
              <article key={p.id} className="bs-card">
                <Link
                  to={`/shop/${p.category?.slug || 'len-soi'}/${p.slug}`}
                  className="bs-card__img"
                >
                  <img
                    src={p.thumbnail || FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length]}
                    alt={p.name}
                    loading="lazy"
                  />
                  {p.tag && <span className="bs-card__tag">{p.tag}</span>}
                </Link>
                <div className="bs-card__body">
                  <span className="bs-card__cat">{p.category?.name || 'CozyYarn'}</span>
                  <h3 className="bs-card__name">
                    <Link to={`/shop/${p.category?.slug || 'len-soi'}/${p.slug}`}>{p.name}</Link>
                  </h3>
                  {p.shortDesc && <p className="bs-card__desc">{p.shortDesc}</p>}
                  <div className="bs-card__foot">
                    <div className="bs-card__price">
                      <strong>{formatVnd(p.price)}</strong>
                      {p.oldPrice && p.oldPrice > p.price && (
                        <del>{formatVnd(p.oldPrice)}</del>
                      )}
                    </div>
                    <Link
                      to={`/shop/${p.category?.slug || 'len-soi'}/${p.slug}`}
                      className="bs-card__cta"
                    >
                      Xem chi tiết
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Contact Section — exact clone */}
      <section className="contact-section" id="contact">
        <div className="contact__inner">
          <div className="contact__grid">
            <form className="contact-form" onSubmit={handleContact}>
              <div className="cf-row">
                <input type="email" placeholder="Email" className="cf-input" required disabled={contactSent} />
                <input type="tel" placeholder="Số điện thoại" className="cf-input" required disabled={contactSent} />
              </div>
              <input
                type="text"
                placeholder="Họ và tên"
                className="cf-input cf-input--full"
                required
                disabled={contactSent}
              />
              <textarea
                placeholder="Nội dung tin nhắn của bạn..."
                className="cf-textarea"
                required
                disabled={contactSent}
              />
              <button type="submit" className="cf-submit" disabled={contactSent}>
                {contactSent ? 'Đã gửi ✓ Cảm ơn bạn' : 'Gửi tin nhắn'}
              </button>
            </form>

            <div className="contact-map contact-map--side">
              <iframe
                title="CozyYarn Map"
                src="https://maps.google.com/maps?q=My+Dinh,+Nam+Tu+Liem,+Ha+Noi,+Vietnam&t=&z=15&ie=UTF8&iwloc=&output=embed"
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>

          <div className="contact-info">
            <div className="ci-card">
              <div className="ci-icon">
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="M6.6 10.8a15.4 15.4 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.5 11.5 0 0 0 3.6.6 1 1 0 0 1 1 1V18a1 1 0 0 1-1 1A17 17 0 0 1 3 5a1 1 0 0 1 1-1h2.5a1 1 0 0 1 1 1c0 1.25.2 2.45.6 3.6a1 1 0 0 1-.25 1L6.6 10.8Z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                </svg>
              </div>
              <span className="ci-label">Điện thoại</span>
              <span className="ci-val">{SITE_CONFIG.contact.phone}</span>
              <p className="ci-desc">Thứ 2 – Thứ 7, 8:00 – 20:00</p>
            </div>
            <div className="ci-card">
              <div className="ci-icon">
                <svg viewBox="0 0 24 24" fill="none">
                  <rect x="2" y="5" width="20" height="14" rx="3" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M2 8 L12 14 L22 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </div>
              <span className="ci-label">Email</span>
              <span className="ci-val">{SITE_CONFIG.contact.email}</span>
              <p className="ci-desc">Phản hồi trong vòng 24 giờ</p>
            </div>
            <div className="ci-card">
              <div className="ci-icon">
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 2C8.1 2 5 5.1 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.9-3.1-7-7-7Z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <circle cx="12" cy="9" r="2.5" stroke="currentColor" strokeWidth="1.8" />
                </svg>
              </div>
              <span className="ci-label">Địa chỉ</span>
              <span className="ci-val">{SITE_CONFIG.contact.address}</span>
              <p className="ci-desc">{SITE_CONFIG.contact.address}</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
