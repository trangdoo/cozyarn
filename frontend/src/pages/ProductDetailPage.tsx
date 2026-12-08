import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { formatVnd } from '@cozyarn/contracts';
import { useAuth } from '@/app/providers';
import { httpRequest } from '@/lib/http';

interface ProductDetailDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  shortDesc: string | null;
  price: number;
  oldPrice: number | null;
  stockQuantity: number;
  unit: string;
  tag: string | null;
  thumbnail: string | null;
  variants: Array<{ label: string; color: string; stock?: number }> | null;
  sizes: string[] | null;
  features: string[] | null;
  category: { id: string; name: string; slug: string } | null;
}

export function ProductDetailPage() {
  const { product: slug } = useParams<{ category: string; product: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, showToast } = useAuth();

  const [selectedVariant, setSelectedVariant] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);

  const productQuery = useQuery({
    queryKey: ['catalog', 'product', slug],
    queryFn: () => httpRequest<ProductDetailDto>(`/catalog/products/${slug}`),
    enabled: Boolean(slug),
  });

  if (productQuery.isPending) {
    return <div style={{ maxWidth: 1180, margin: '60px auto', padding: '0 24px' }}>Đang tải sản phẩm...</div>;
  }

  const p = productQuery.data;
  if (!p) {
    return (
      <div style={{ maxWidth: 1180, margin: '60px auto', padding: '0 24px', textAlign: 'center' }}>
        <h2>Không tìm thấy sản phẩm</h2>
        <Link to="/shop" className="btn-main" style={{ display: 'inline-block', marginTop: 16 }}>
          Quay lại cửa hàng
        </Link>
      </div>
    );
  }

  const activeVariant = selectedVariant || p.variants?.[0]?.label || '';
  const activeSize = selectedSize || p.sizes?.[0] || '';

  const handleAddToCart = async (goToCheckout = false) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setAdding(true);
    try {
      await httpRequest('/cart/items', {
        method: 'POST',
        body: JSON.stringify({
          productId: p.id,
          variant: activeVariant || undefined,
          size: activeSize || undefined,
          quantity: qty,
        }),
      });
      await queryClient.invalidateQueries({ queryKey: ['cart'] });
      showToast(`Đã thêm ${qty} ${p.unit} "${p.name}" vào giỏ hàng!`);
      if (goToCheckout) navigate('/thanh-toan');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể thêm vào giỏ hàng.');
    } finally {
      setAdding(false);
    }
  };

  return (
    <section className="pd-page" style={{ maxWidth: 1180, margin: '36px auto 72px', padding: '0 24px' }}>
      <nav className="policy-breadcrumb" aria-label="breadcrumb" style={{ marginBottom: 24 }}>
        <Link to="/">Trang chủ</Link>
        <span>›</span>
        <Link to="/shop">Cửa hàng</Link>
        {p.category && (
          <>
            <span>›</span>
            <Link to={`/shop?category=${p.category.slug}`}>{p.category.name}</Link>
          </>
        )}
        <span>›</span>
        <span className="policy-breadcrumb__current">{p.name}</span>
      </nav>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 36,
          background: '#fff',
          border: '1px solid #f5d6e3',
          borderRadius: 24,
          padding: 28,
          boxShadow: '0 10px 30px rgba(240, 100, 160, 0.08)',
        }}
      >
        <div>
          <img
            src={p.thumbnail || '/images/1.jpg'}
            alt={p.name}
            style={{ width: '100%', borderRadius: 18, objectFit: 'cover', maxHeight: 460 }}
          />
        </div>

        <div>
          {p.tag && <span className="section-chip">{p.tag}</span>}
          <h1 style={{ fontSize: 28, fontWeight: 800, margin: '10px 0 8px' }}>{p.name}</h1>
          <p style={{ color: '#9e7588', fontSize: 14, marginBottom: 18 }}>{p.shortDesc}</p>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 20 }}>
            <strong style={{ fontSize: 28, color: '#e0588d' }}>{formatVnd(p.price)}</strong>
            {p.oldPrice && p.oldPrice > p.price && (
              <del style={{ color: '#b896a6', fontSize: 16 }}>{formatVnd(p.oldPrice)}</del>
            )}
            <span style={{ marginLeft: 'auto', fontSize: 13, color: '#8f6277' }}>
              Còn <strong>{p.stockQuantity}</strong> {p.unit}
            </span>
          </div>

          {Array.isArray(p.variants) && p.variants.length > 0 && (
            <div style={{ marginBottom: 18 }}>
              <p style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Màu sắc:</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {p.variants.map((v) => (
                  <button
                    key={v.label}
                    type="button"
                    onClick={() => setSelectedVariant(v.label)}
                    className={`bs-tab${activeVariant === v.label ? ' active' : ''}`}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                  >
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        background: v.color,
                        border: '1px solid rgba(0,0,0,0.15)',
                      }}
                    />
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {Array.isArray(p.sizes) && p.sizes.length > 0 && (
            <div style={{ marginBottom: 18 }}>
              <p style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Kích cỡ:</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {p.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    className={`bs-tab${activeSize === s ? ' active' : ''}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginTop: 24 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                border: '1px solid #f5d6e3',
                borderRadius: 999,
                overflow: 'hidden',
              }}
            >
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                style={{ padding: '8px 14px', border: 'none', background: '#fff7fb', cursor: 'pointer' }}
              >
                −
              </button>
              <span style={{ padding: '0 14px', fontWeight: 700 }}>{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(Math.max(1, p.stockQuantity), q + 1))}
                style={{ padding: '8px 14px', border: 'none', background: '#fff7fb', cursor: 'pointer' }}
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={adding || p.stockQuantity <= 0}
              onClick={() => handleAddToCart(false)}
              className="cart-btn cart-btn--ghost"
            >
              Thêm vào giỏ hàng
            </button>
            <button
              type="button"
              disabled={adding || p.stockQuantity <= 0}
              onClick={() => handleAddToCart(true)}
              className="cart-btn cart-btn--primary"
            >
              Mua ngay
            </button>
          </div>

          {Array.isArray(p.features) && p.features.length > 0 && (
            <ul style={{ marginTop: 24, paddingLeft: 18, color: '#7f4e63', fontSize: 14, lineHeight: 1.8 }}>
              {p.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          )}

          {p.description && (
            <div style={{ marginTop: 20, paddingTop: 18, borderTop: '1px dashed #f5d6e3', fontSize: 14, lineHeight: 1.7 }}>
              {p.description}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
