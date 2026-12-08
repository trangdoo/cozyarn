import { Link, useParams } from 'react-router-dom';

const POLICIES: Record<string, { title: string; body: string }> = {
  'doi-tra': {
    title: 'Chính sách đổi trả CozyYarn',
    body: 'CozyYarn hỗ trợ đổi trả miễn phí trong vòng 7 ngày kể từ khi nhận hàng nếu sản phẩm lỗi từ nhà sản xuất, giao sai màu hoặc thiếu cuộn len. Sản phẩm đổi trả cần giữ nguyên tem mác và chưa qua sử dụng.',
  },
  'van-chuyen': {
    title: 'Chính sách vận chuyển & miễn phí ship',
    body: 'Phí vận chuyển tiêu chuẩn toàn quốc: 25.000 ₫. Miễn phí vận chuyển cho đơn hàng từ 500.000 ₫ hoặc từ 10 sản phẩm trở lên.',
  },
  'mua-hang': {
    title: 'Chính sách mua hàng',
    body: 'Khách hàng đặt hàng trực tiếp trên website CozyYarn, hỗ trợ thanh toán COD hoặc chuyển khoản VietQR tự động đối soát qua SePay.',
  },
};

export function PolicyPage() {
  const { slug } = useParams<{ slug: string }>();
  const policy = (slug && POLICIES[slug]) || POLICIES['doi-tra'];

  return (
    <section style={{ maxWidth: 860, margin: '40px auto 80px', padding: '0 24px' }}>
      <nav className="policy-breadcrumb" style={{ marginBottom: 20 }}>
        <Link to="/">Trang chủ</Link>
        <span>›</span>
        <span className="policy-breadcrumb__current">{policy.title}</span>
      </nav>
      <article
        style={{
          background: '#fff',
          border: '1px solid #f5d6e3',
          borderRadius: 24,
          padding: 36,
        }}
      >
        <h1 style={{ fontSize: 28, fontWeight: 800, marginTop: 0 }}>{policy.title}</h1>
        <p style={{ fontSize: 15, lineHeight: 1.8, color: '#7f4e63' }}>{policy.body}</p>
      </article>
    </section>
  );
}
