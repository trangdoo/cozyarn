import { Link } from 'react-router-dom';

export function AboutPage() {
  return (
    <section className="about-page" style={{ maxWidth: 1180, margin: '40px auto 80px', padding: '0 24px' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 32,
          alignItems: 'center',
          background: '#fff7fb',
          border: '1px solid #f5d6e3',
          borderRadius: 28,
          padding: 36,
        }}
      >
        <div>
          <span className="section-chip">Câu chuyện CozyYarn</span>
          <h1 style={{ fontSize: 34, fontWeight: 800, margin: '12px 0 14px' }}>
            Gửi gắm yêu thương trong từng cuộn len nhỏ
          </h1>
          <p style={{ fontSize: 15, lineHeight: 1.8, color: '#7f4e63' }}>
            CozyYarn ra đời từ niềm đam mê đan móc thủ công và mong muốn mang đến nguồn len sợi mềm mại,
            an toàn, bảng màu pastel tinh tế cùng những bộ Kit DIY thân thiện cho cả người mới bắt đầu.
          </p>
          <div style={{ marginTop: 24, display: 'flex', gap: 12 }}>
            <Link to="/shop" className="btn-main">
              Khám phá cửa hàng
            </Link>
            <Link to="/blog" className="cart-btn cart-btn--ghost">
              Đọc blog hướng dẫn
            </Link>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <img
            src="/images/aboutus1.jpg"
            alt="CozyYarn Studio 1"
            style={{ width: '100%', borderRadius: 20, objectFit: 'cover', height: 260 }}
          />
          <img
            src="/images/aboutus2.jpg"
            alt="CozyYarn Studio 2"
            style={{ width: '100%', borderRadius: 20, objectFit: 'cover', height: 260, marginTop: 24 }}
          />
        </div>
      </div>
    </section>
  );
}
