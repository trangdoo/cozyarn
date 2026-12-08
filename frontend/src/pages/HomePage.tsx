import { useQuery } from '@tanstack/react-query';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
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

const FALLBACK_IMAGES = [
  '/images/1.jpg',
  '/images/2.jpg',
  '/images/3.jpg',
  '/images/4.jpg',
  '/images/5.jpg',
  '/images/6.jpg',
];

export function HomePage() {
  const slides = SITE_CONFIG.carousel;
  const [slideIdx, setSlideIdx] = useState(Math.floor(slides.length / 2));
  const [trackOffset, setTrackOffset] = useState(0);
  const [activeTab, setActiveTab] = useState<string>('all');
  const [bsPage, setBsPage] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSent, setNewsletterSent] = useState(false);
  const [contactSent, setContactSent] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<Array<HTMLElement | null>>([]);

  // Exact coverflow centering math from legacy home.js
  const recenterCarousel = useCallback((idx: number) => {
    const viewport = viewportRef.current;
    const center = slideRefs.current[idx];
    if (!viewport || !center) return;
    const slideCenter = center.offsetLeft + center.offsetWidth / 2;
    const viewportCenter = viewport.clientWidth / 2;
    setTrackOffset(viewportCenter - slideCenter);
  }, []);

  useEffect(() => {
    recenterCarousel(slideIdx);
    const onResize = () => recenterCarousel(slideIdx);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [slideIdx, recenterCarousel]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIdx((i) => (i + 1) % slides.length);
    }, 3500);
    return () => window.clearInterval(timer);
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

  const perPage = 3;
  const totalBsPages = Math.max(1, Math.ceil(filteredProducts.length / perPage));
  const safeBsPage = Math.min(bsPage, totalBsPages - 1);
  const visibleProducts = filteredProducts.slice(
    safeBsPage * perPage,
    safeBsPage * perPage + perPage,
  );

  const handleNewsletter = (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newsletterEmail.trim())) return;
    setNewsletterSent(true);
  };

  const handleContact = (e: FormEvent) => {
    e.preventDefault();
    setContactSent(true);
  };

  return (
    <>
      {/* 1. HOME CAROUSEL (1:1 clone of home.blade.php + home.js coverflow) */}
      <section className="home-carousel" id="home">
        <div className="carousel-viewport" ref={viewportRef}>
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
            style={{ transform: `translateX(${trackOffset}px)` }}
          >
            {slides.map((slide, idx) => {
              const isCenter = idx === slideIdx;
              const isSide =
                Math.abs(idx - slideIdx) === 1 || Math.abs(idx - slideIdx) === slides.length - 1;
              return (
                <article
                  key={slide.title}
                  ref={(el) => {
                    slideRefs.current[idx] = el;
                  }}
                  onClick={() => !isCenter && setSlideIdx(idx)}
                  className={`slide-card${isCenter ? ' is-center' : ''}${!isCenter && isSide ? ' side' : ''}`}
                >
                  <div className={`slide-bg ${slide.tone}`}>
                    <img src={slide.image} alt={slide.title} className="slide-img" />
                  </div>
                  <div className={`card-content${isCenter ? ' txt-animate' : ''}`}>
                    {slide.small && <small>{slide.small}</small>}
                    <h2>
                      {[...slide.title].map((ch, charIdx) =>
                        ch === ' ' ? (
                          <span key={charIdx} className="sc sc--space">
                            {' '}
                          </span>
                        ) : (
                          <span
                            key={charIdx}
                            className="sc"
                            style={{ '--si': charIdx } as React.CSSProperties}
                          >
                            {ch}
                          </span>
                        ),
                      )}
                    </h2>
                    <p>{slide.desc}</p>
                    <Link className="btn-main" to={slide.btnUrl}>
                      {slide.btnText}
                    </Link>
                  </div>
                </article>
              );
            })}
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
              className={idx === slideIdx ? 'active' : ''}
              aria-label={`Slide ${idx + 1}`}
              onClick={() => setSlideIdx(idx)}
            />
          ))}
        </div>
      </section>

      {/* 2. TAGLINE */}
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
        <div className="tagline-center rv--in">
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

      {/* 3. BESTSELLER SECTION (exact classes from home/index.blade.php) */}
      <section className="bestseller is-visible">
        <div className="bestseller__inner">
          <div className="bestseller__header rv--in">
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
                  onClick={() => {
                    setActiveTab(t.key);
                    setBsPage(0);
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <span className="bs-badge">Sản phẩm bán chạy</span>
          </div>

          <div className="bs-slider-wrap">
            <button
              type="button"
              className="bs-nav bs-nav--prev"
              aria-label="Trang trước"
              disabled={safeBsPage === 0}
              onClick={() => setBsPage((p) => Math.max(0, p - 1))}
            >
              ‹
            </button>

            <div className="bs-grid">
              {productsQuery.isPending && (
                <p style={{ padding: '40px', gridColumn: '1 / -1', textAlign: 'center' }}>
                  Đang tải sản phẩm CozyYarn...
                </p>
              )}
              {!productsQuery.isPending && visibleProducts.length === 0 && (
                <p style={{ padding: '40px', gridColumn: '1 / -1', textAlign: 'center' }}>
                  Chưa có sản phẩm trong mục này. Chạy <code>npm run db:seed</code> để nạp sản phẩm mẫu.
                </p>
              )}
              {visibleProducts.map((p, idx) => (
                <article key={p.id} className="bs-card card-enter rv--in">
                  <div className="bs-card__img">
                    <img
                      src={p.thumbnail || FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length]}
                      alt={p.name}
                    />
                    {p.tag && <span className="bs-card__tag">{p.tag}</span>}
                    <span className="bs-card__img-shine" aria-hidden="true" />
                  </div>
                  <div className="bs-card__body">
                    <h3 className="bs-card__name">{p.name}</h3>
                    <p className="bs-card__desc">{p.shortDesc}</p>
                    <div className="bs-card__footer">
                      <span className="bs-card__price">{formatVnd(p.price)}</span>
                      <Link
                        to={`/shop/${p.category?.slug || 'len-soi'}/${p.slug}`}
                        className="bs-card__btn"
                      >
                        Xem ngay
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <button
              type="button"
              className="bs-nav bs-nav--next"
              aria-label="Trang tiếp"
              disabled={safeBsPage >= totalBsPages - 1}
              onClick={() => setBsPage((p) => Math.min(totalBsPages - 1, p + 1))}
            >
              ›
            </button>
          </div>

          <div className="bs-pagination rv--in">
            {Array.from({ length: totalBsPages }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                className={idx === safeBsPage ? 'active' : ''}
                onClick={() => setBsPage(idx)}
                aria-label={`Trang ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 4. ABOUT US SECTION (1:1 clone) */}
      <section className="au-section is-visible" id="about">
        <div className="au-container">
          <div className="au-left">
            <div className="au-left__body rv--in">
              <div className="au-left__top">
                <div className="au-left__text">
                  <span className="au-label">Về chúng tôi</span>
                  <h2 className="au-title">
                    Tiệm len
                    <br />
                    nhỏ xinh
                    <br />
                    của bạn.
                  </h2>
                </div>
                <div className="au-left__img-wrap">
                  <img className="au-img au-img--front" src="/images/aboutus1.jpg" alt="CozyYarn" />
                  <img className="au-img au-img--back" src="/images/aboutus2.jpg" alt="CozyYarn" />
                </div>
              </div>
              <p className="au-intro">
                CozyYarn được tạo ra từ tình yêu với những sợi len mềm mại và niềm đam mê handmade —
                nơi mỗi cuộn len đều mang theo một câu chuyện riêng.
              </p>
            </div>

            <div className="au-founder rv--in">
              <a
                className="au-founder__avatar"
                href={SITE_CONFIG.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram của Chan Doo"
              >
                <img className="au-founder__photo" src="/images/trangiu.jpg" alt="Chan Doo" />
                <span className="au-founder__ig" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <rect x="2" y="2" width="20" height="20" rx="5" stroke="currentColor" strokeWidth="1.8" />
                    <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.8" />
                    <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" />
                  </svg>
                </span>
              </a>
              <div className="au-founder__info">
                <span className="au-founder__name">Chan Doo</span>
                <span className="au-founder__role">Founder &amp; Creative Director</span>
                <p className="au-founder__quote">
                  &ldquo;Mỗi cuộn len là một câu chuyện - tôi ở đây để giúp bạn kể câu chuyện của
                  mình.&rdquo;
                </p>
              </div>
            </div>
          </div>

          <div className="au-right">
            <div className="au-right__body rv--in">
              <span className="au-label">Câu chuyện</span>
              <h3 className="au-right-title">
                Được tạo ra từ
                <br />
                tình yêu &amp; sợi len
              </h3>
              <p className="au-right-text">
                CozyYarn bắt đầu từ một góc nhỏ trong căn phòng của một cô gái yêu thích đan móc. Từ
                những cuộn len đầu tiên được chọn lọc kỹ càng, chúng tôi dần trở thành ngôi nhà
                chung của cộng đồng yêu handmade.
              </p>
              <p className="au-right-text">
                Dù bạn là người mới hay thợ lâu năm - CozyYarn luôn có thứ gì đó dành riêng cho bạn.
              </p>
              <ul className="au-values">
                <li className="rv--in">
                  <svg viewBox="0 0 18 18" fill="none">
                    <circle cx="9" cy="9" r="8" fill="currentColor" opacity="0.12" />
                    <path d="M5.5 9 L7.5 11 L12.5 6.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Len &amp; phụ kiện chọn lọc kỹ càng
                </li>
                <li className="rv--in">
                  <svg viewBox="0 0 18 18" fill="none">
                    <circle cx="9" cy="9" r="8" fill="currentColor" opacity="0.12" />
                    <path d="M5.5 9 L7.5 11 L12.5 6.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Giao hàng toàn quốc 2–4 ngày làm việc
                </li>
                <li className="rv--in">
                  <svg viewBox="0 0 18 18" fill="none">
                    <circle cx="9" cy="9" r="8" fill="currentColor" opacity="0.12" />
                    <path d="M5.5 9 L7.5 11 L12.5 6.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Hỗ trợ tư vấn nhiệt tình 24/7
                </li>
              </ul>
            </div>

            <div className="au-cta rv--in">
              <p className="au-cta__text">Nhận thông báo sản phẩm mới &amp; ưu đãi độc quyền</p>
              <form className="au-cta__form" onSubmit={handleNewsletter}>
                <input
                  type="email"
                  className="au-cta__input"
                  placeholder="Email của bạn..."
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  disabled={newsletterSent}
                />
                <button type="submit" className="au-cta__btn" disabled={newsletterSent}>
                  {newsletterSent ? 'Đã đăng ký ✓' : 'Đăng ký'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* 5. STATS BAR */}
      <section className="stats-bar is-visible">
        <div className="stats-bar__inner">
          <div className="stats-bar__item rv--in">
            <span className="stats-bar__num">200+</span>
            <span className="stats-bar__lbl">Loại sản phẩm</span>
            <span className="stats-bar__underline" />
          </div>
          <div className="stats-bar__divider" aria-hidden="true" />
          <div className="stats-bar__item rv--in">
            <span className="stats-bar__num">1500+</span>
            <span className="stats-bar__lbl">Khách hàng hài lòng</span>
            <span className="stats-bar__underline" />
          </div>
          <div className="stats-bar__divider" aria-hidden="true" />
          <div className="stats-bar__item rv--in">
            <span className="stats-bar__num">100%</span>
            <span className="stats-bar__lbl">Chất lượng kiểm định</span>
            <span className="stats-bar__underline" />
          </div>
          <div className="stats-bar__divider" aria-hidden="true" />
          <div className="stats-bar__item rv--in">
            <span className="stats-bar__num">4.9★</span>
            <span className="stats-bar__lbl">Đánh giá trung bình</span>
            <span className="stats-bar__underline" />
          </div>
        </div>
      </section>

      {/* 6. VALUES SECTION */}
      <section className="values-section is-visible">
        <div className="values-wave" aria-hidden="true">
          <svg viewBox="0 0 1440 64" preserveAspectRatio="none">
            <path
              d="M0,28 C180,64 360,0 540,32 C720,64 900,4 1080,36 C1260,64 1380,20 1440,32 L1440,0 L0,0 Z"
              fill="white"
            />
          </svg>
        </div>

        <div className="values-section__inner">
          <div className="values-section__head">
            <span className="section-chip rv--in">Giá trị cốt lõi</span>
            <h2 className="section-heading rv--in">
              Chúng tôi mang lại
              <br />
              những giá trị gì?
            </h2>
            <p className="section-sub rv--in">
              Mỗi quyết định tại CozyYarn đều xuất phát từ một câu hỏi: điều này có tốt hơn cho khách
              hàng không?
            </p>
          </div>
          <div className="values-grid">
            {[
              {
                title: 'Chọn lọc kỹ càng',
                desc: 'Mỗi cuộn len và phụ kiện được kiểm tra chất lượng nghiêm ngặt trước khi đến tay bạn.',
              },
              {
                title: 'Giá cả minh bạch',
                desc: 'Không phí ẩn, không markup vô lý. Chất lượng tốt với mức giá hợp lý cho mọi người.',
              },
              {
                title: 'Giao hàng tận tâm',
                desc: 'Đóng gói cẩn thận từng đơn hàng như gói quà cho người thân. Giao toàn quốc 2–4 ngày.',
              },
              {
                title: 'Cộng đồng ấm áp',
                desc: 'Chia sẻ mẫu đan móc, hỏi đáp kỹ thuật và kết nối cộng đồng yêu thích handmade.',
              },
            ].map((v) => (
              <div key={v.title} className="value-card rv--in">
                <h3>{v.title}</h3>
                <p>{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. CONTACT SECTION */}
      <section className="contact-section is-visible" id="contact">
        <div className="contact__inner">
          <div className="contact__grid">
            <form className="contact-form rv--in" onSubmit={handleContact}>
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

            <div className="contact-map contact-map--side rv--in">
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
            <div className="ci-card rv--in">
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
            <div className="ci-card rv--in">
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
            <div className="ci-card rv--in">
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
