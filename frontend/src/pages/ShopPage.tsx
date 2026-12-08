import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { formatVnd } from '@cozyarn/contracts';
import { httpRequest } from '@/lib/http';

interface CategoryDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  tag: string | null;
  image: string | null;
  productCount: number;
}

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

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get('category') || '';
  const q = searchParams.get('q') || '';
  const sort = searchParams.get('sort') || 'newest';

  const categoriesQuery = useQuery({
    queryKey: ['catalog', 'categories'],
    queryFn: () => httpRequest<CategoryDto[]>('/catalog/categories'),
  });

  const qs = new URLSearchParams();
  if (category) qs.set('category', category);
  if (q) qs.set('q', q);
  if (sort) qs.set('sort', sort);
  qs.set('limit', '24');

  const productsQuery = useQuery({
    queryKey: ['catalog', 'products', category, q, sort],
    queryFn: () => httpRequest<{ items: ProductDto[]; total: number }>(`/catalog/products?${qs}`),
  });

  const categories = categoriesQuery.data ?? [];
  const products = productsQuery.data?.items ?? [];

  const updateFilter = (patch: Record<string, string>) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    setSearchParams(next);
  };

  return (
    <>
      <section className="shop-hero">
        <div className="shop-hero__deco shop-hero__deco--1" aria-hidden="true" />
        <div className="shop-hero__deco shop-hero__deco--2" aria-hidden="true" />

        <div className="shop-hero__inner">
          <nav className="policy-breadcrumb" aria-label="breadcrumb">
            <Link to="/">Trang chủ</Link>
            <span aria-hidden="true">›</span>
            <span className="policy-breadcrumb__current">Cửa hàng</span>
          </nav>
          <span className="section-chip">Danh mục CozyYarn</span>
          <h1 className="shop-hero__title">Khám phá thế giới len sợi handmade</h1>
          <p className="shop-hero__sub">
            Tìm thấy {productsQuery.data?.total ?? 0} sản phẩm chất lượng cao cho dự án của bạn.
          </p>
        </div>
      </section>

      <section className="shop-cats">
        <div className="shop-cats__inner">
          {/* Category cards */}
          <div className="shop-cats__grid" style={{ marginBottom: '40px' }}>
            {categories.map((cat, idx) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateFilter({ category: category === cat.slug ? '' : cat.slug })}
                className="cat-card"
                style={{
                  textAlign: 'left',
                  cursor: 'pointer',
                  border: category === cat.slug ? '2px solid #e06a99' : undefined,
                }}
              >
                <div className="cat-card__img">
                  <img
                    src={cat.image || FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length]}
                    alt={cat.name}
                  />
                  <span className="cat-card__count">{cat.productCount} sản phẩm</span>
                </div>
                <div className="cat-card__body">
                  <span className="cat-card__tag">{cat.tag || 'CozyYarn'}</span>
                  <h3 className="cat-card__name">{cat.name}</h3>
                  <p className="cat-card__desc">{cat.description}</p>
                </div>
              </button>
            ))}
          </div>

          {/* Filter bar */}
          <div className="bestseller__header" style={{ marginBottom: '24px' }}>
            <div className="bs-tabs">
              <button
                type="button"
                className={`bs-tab${!category ? ' active' : ''}`}
                onClick={() => updateFilter({ category: '' })}
              >
                Tất cả
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`bs-tab${category === c.slug ? ' active' : ''}`}
                  onClick={() => updateFilter({ category: c.slug })}
                >
                  {c.name}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <input
                type="search"
                value={q}
                onChange={(e) => updateFilter({ q: e.target.value })}
                placeholder="Tìm kiếm sản phẩm..."
                className="cf-input"
                style={{ padding: '8px 14px', minWidth: '210px' }}
              />
              <select
                value={sort}
                onChange={(e) => updateFilter({ sort: e.target.value })}
                className="cf-input"
                style={{ padding: '8px 14px' }}
              >
                <option value="newest">Mới nhất</option>
                <option value="price_asc">Giá tăng dần</option>
                <option value="price_desc">Giá giảm dần</option>
                <option value="name_asc">Tên A–Z</option>
              </select>
            </div>
          </div>

          {/* Product grid */}
          <div className="bs-grid">
            {products.map((p, idx) => (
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
                      {p.oldPrice && p.oldPrice > p.price && <del>{formatVnd(p.oldPrice)}</del>}
                    </div>
                    <Link
                      to={`/shop/${p.category?.slug || 'len-soi'}/${p.slug}`}
                      className="bs-card__cta"
                    >
                      Mua ngay
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
