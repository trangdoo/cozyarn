import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { formatVnd } from '@cozyarn/contracts';
import { useAuth } from '@/app/providers';
import { httpRequest } from '@/lib/http';

interface CartDto {
  items: Array<{
    id: string;
    productSlug: string;
    categorySlug: string;
    name: string;
    thumbnail: string | null;
    unit: string;
    variant: string | null;
    size: string | null;
    price: number;
    quantity: number;
    selected: boolean;
    lineTotal: number;
  }>;
  totalItems: number;
  selectedSubtotal: number;
}

export function CartPage() {
  const { user, authReady } = useAuth();
  const queryClient = useQueryClient();

  const cartQuery = useQuery({
    queryKey: ['cart', user?.id],
    queryFn: () => httpRequest<CartDto>('/cart'),
    enabled: Boolean(user),
  });

  const updateItem = async (id: string, body: { quantity?: number; selected?: boolean }) => {
    await httpRequest(`/cart/items/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
    await queryClient.invalidateQueries({ queryKey: ['cart'] });
  };

  const removeItem = async (id: string) => {
    await httpRequest(`/cart/items/${id}`, { method: 'DELETE' });
    await queryClient.invalidateQueries({ queryKey: ['cart'] });
  };

  if (!authReady) return null;

  if (!user) {
    return (
      <section style={{ maxWidth: 720, margin: '60px auto', padding: '0 24px', textAlign: 'center' }}>
        <div style={{ background: '#fff', border: '1px solid #f5d6e3', borderRadius: 24, padding: 40 }}>
          <h1 style={{ fontSize: 26, fontWeight: 800 }}>Giỏ hàng của bạn</h1>
          <p style={{ color: '#9e7588', margin: '12px 0 24px' }}>
            Vui lòng đăng nhập để xem và quản lý giỏ hàng CozyYarn.
          </p>
          <Link to="/login" className="cart-btn cart-btn--primary">
            Đăng nhập ngay
          </Link>
        </div>
      </section>
    );
  }

  const cart = cartQuery.data;

  return (
    <section style={{ maxWidth: 1180, margin: '36px auto 72px', padding: '0 24px' }}>
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 24 }}>
        Giỏ hàng ({cart?.totalItems ?? 0} sản phẩm)
      </h1>

      {!cart || cart.items.length === 0 ? (
        <div
          style={{
            background: '#fff',
            border: '1px solid #f5d6e3',
            borderRadius: 24,
            padding: 48,
            textAlign: 'center',
          }}
        >
          <p style={{ color: '#9e7588', marginBottom: 20 }}>Giỏ hàng của bạn đang trống.</p>
          <Link to="/shop" className="cart-btn cart-btn--primary">
            Tiếp tục mua sắm
          </Link>
        </div>
      ) : (
        <div className="cozy-two-col">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {cart.items.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  background: '#fff',
                  border: '1px solid #f5d6e3',
                  borderRadius: 20,
                  padding: 16,
                }}
              >
                <input
                  type="checkbox"
                  checked={item.selected}
                  onChange={(e) => updateItem(item.id, { selected: e.target.checked })}
                />
                <img
                  src={item.thumbnail || '/images/1.jpg'}
                  alt={item.name}
                  style={{ width: 68, height: 68, borderRadius: 12, objectFit: 'cover' }}
                />
                <div style={{ flex: 1 }}>
                  <Link
                    to={`/shop/${item.categorySlug}/${item.productSlug}`}
                    style={{ fontWeight: 700, fontSize: 15 }}
                  >
                    {item.name}
                  </Link>
                  <p style={{ fontSize: 13, color: '#9e7588', margin: '4px 0 0' }}>
                    {[item.variant, item.size].filter(Boolean).join(' · ') || 'Mặc định'} ·{' '}
                    {formatVnd(item.price)} / {item.unit}
                  </p>
                </div>

                <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid #f5d6e3', borderRadius: 999 }}>
                  <button
                    type="button"
                    onClick={() => updateItem(item.id, { quantity: Math.max(1, item.quantity - 1) })}
                    style={{ padding: '4px 12px', border: 'none', background: 'transparent', cursor: 'pointer' }}
                  >
                    −
                  </button>
                  <span style={{ padding: '0 8px', fontWeight: 700 }}>{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateItem(item.id, { quantity: item.quantity + 1 })}
                    style={{ padding: '4px 12px', border: 'none', background: 'transparent', cursor: 'pointer' }}
                  >
                    +
                  </button>
                </div>

                <strong style={{ minWidth: 100, textAlign: 'right', color: '#e0588d' }}>
                  {formatVnd(item.lineTotal)}
                </strong>

                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  style={{ border: 'none', background: 'transparent', color: '#c45b7c', cursor: 'pointer', fontWeight: 700 }}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          <aside
            style={{
              background: '#fff',
              border: '1px solid #f5d6e3',
              borderRadius: 24,
              padding: 24,
            }}
          >
            <h2 style={{ fontSize: 18, fontWeight: 800, marginTop: 0 }}>Tóm tắt đơn hàng</h2>
            <div style={{ display: 'flex', justifyContent: 'space-between', margin: '16px 0' }}>
              <span>Tạm tính:</span>
              <strong style={{ fontSize: 20, color: '#e0588d' }}>{formatVnd(cart.selectedSubtotal)}</strong>
            </div>
            <p style={{ fontSize: 12, color: '#9e7588', marginBottom: 20 }}>
              Miễn phí vận chuyển cho đơn từ 500.000 ₫ hoặc từ 10 sản phẩm.
            </p>
            <Link
              to={cart.items.some((i) => i.selected) ? '/thanh-toan' : '#'}
              onClick={(e) => {
                if (!cart.items.some((i) => i.selected)) e.preventDefault();
              }}
              className="cart-btn cart-btn--primary"
              style={{
                display: 'block',
                textAlign: 'center',
                width: '100%',
                opacity: cart.items.some((i) => i.selected) ? 1 : 0.5,
                pointerEvents: cart.items.some((i) => i.selected) ? 'auto' : 'none',
              }}
            >
              Tiến hành thanh toán
            </Link>
          </aside>
        </div>
      )}
    </section>
  );
}
