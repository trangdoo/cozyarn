import { Link, useParams } from 'react-router-dom';

export function OrderSuccessPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <section style={{ maxWidth: 680, margin: '60px auto 80px', padding: '0 24px', textAlign: 'center' }}>
      <div
        style={{
          background: '#fff',
          border: '1px solid #f5d6e3',
          borderRadius: 28,
          padding: 40,
          boxShadow: '0 10px 30px rgba(240, 100, 160, 0.08)',
        }}
      >
        <div style={{ fontSize: 48, marginBottom: 12 }}>🎉</div>
        <h1 style={{ fontSize: 28, fontWeight: 800, margin: '0 0 10px' }}>Đặt hàng thành công!</h1>
        <p style={{ color: '#9e7588', marginBottom: 24 }}>
          Cảm ơn bạn đã ủng hộ CozyYarn. Mã đơn hàng của bạn là <strong>#DH{id}</strong>.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
          <Link to="/don-hang" className="cart-btn cart-btn--primary">
            Xem đơn hàng của tôi
          </Link>
          <Link to="/shop" className="cart-btn cart-btn--ghost">
            Tiếp tục mua sắm
          </Link>
        </div>
      </div>
    </section>
  );
}
