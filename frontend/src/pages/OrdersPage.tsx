import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { formatVnd } from '@cozyarn/contracts';
import { useAuth } from '@/app/providers';
import { httpRequest } from '@/lib/http';

interface OrderDto {
  id: string;
  orderCode: string;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  items: Array<{ id: string; name: string; quantity: number; price: number }>;
}

export function OrdersPage() {
  const { user, showToast } = useAuth();
  const queryClient = useQueryClient();

  const ordersQuery = useQuery({
    queryKey: ['orders', user?.id],
    queryFn: () => httpRequest<OrderDto[]>('/orders'),
    enabled: Boolean(user),
  });

  const handleCancel = async (id: string) => {
    await httpRequest(`/orders/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason: 'Khách hàng hủy đơn' }),
    });
    showToast(`Đã hủy đơn #DH${id}`);
    await queryClient.invalidateQueries({ queryKey: ['orders'] });
  };

  if (!user) {
    return (
      <section style={{ maxWidth: 680, margin: '60px auto', padding: '0 24px', textAlign: 'center' }}>
        <Link to="/login" className="cart-btn cart-btn--primary">
          Đăng nhập để xem đơn hàng
        </Link>
      </section>
    );
  }

  const orders = ordersQuery.data ?? [];

  return (
    <section style={{ maxWidth: 960, margin: '36px auto 72px', padding: '0 24px' }}>
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 24 }}>Đơn hàng của tôi</h1>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {orders.map((o) => (
          <div
            key={o.id}
            style={{
              background: '#fff',
              border: '1px solid #f5d6e3',
              borderRadius: 20,
              padding: 20,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <strong>#{o.orderCode} · {o.paymentMethod.toUpperCase()} ({o.paymentStatus})</strong>
              <span className="section-chip">{o.status}</span>
            </div>
            <ul style={{ margin: '0 0 12px', paddingLeft: 18, fontSize: 14, color: '#7f4e63' }}>
              {o.items.map((it) => (
                <li key={it.id}>
                  {it.name} × {it.quantity} — {formatVnd(it.price * it.quantity)}
                </li>
              ))}
            </ul>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ color: '#e0588d', fontSize: 16 }}>Tổng: {formatVnd(o.totalAmount)}</strong>
              <div style={{ display: 'flex', gap: 10 }}>
                {o.paymentMethod === 'bank' && o.paymentStatus !== 'paid' && o.status !== 'cancelled' && (
                  <Link to={`/thanh-toan/quet-qr/${o.id}`} className="cart-btn cart-btn--primary">
                    Quét VietQR
                  </Link>
                )}
                {o.status === 'pending' && (
                  <button
                    type="button"
                    onClick={() => handleCancel(o.id)}
                    className="cart-btn cart-btn--ghost"
                  >
                    Hủy đơn
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
