import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { formatVnd } from '@cozyarn/contracts';
import { httpRequest } from '@/lib/http';

interface PaymentDto {
  orderId: string;
  orderCode: string;
  amount: number;
  bankId: string;
  accountNo: string;
  accountName: string;
  transferContent: string;
  qrUrl: string;
  paid: boolean;
}

export function VietQrPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<PaymentDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;

    const load = async () => {
      try {
        const res = await httpRequest<PaymentDto>(`/orders/${id}/payment`);
        if (!active) return;
        setData(res);
        if (res.paid) {
          navigate(`/dat-hang-thanh-cong/${id}`, { replace: true });
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Không tải được mã QR.');
      }
    };

    void load();
    const timer = setInterval(() => void load(), 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [id, navigate]);

  if (error) return <div style={{ maxWidth: 680, margin: '60px auto', padding: '0 24px' }}>{error}</div>;
  if (!data) return <div style={{ maxWidth: 680, margin: '60px auto', padding: '0 24px' }}>Đang tạo mã VietQR...</div>;

  return (
    <section className="pay-page" style={{ maxWidth: 920, margin: '36px auto 72px', padding: '0 24px' }}>
      <div style={{ textAlign: 'center', marginBottom: 28 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800 }}>Quét mã VietQR — Đơn #{data.orderCode}</h1>
        <p style={{ color: '#9e7588' }}>
          Hệ thống SePay sẽ tự động xác nhận trong vài giây sau khi nhận đúng số tiền.
        </p>
        <div className="pay-steps">
          <span className="pay-step is-done">1. Giỏ hàng</span>
          <span className="pay-step is-done">2. Thông tin</span>
          <span className="pay-step is-active">3. Quét QR</span>
          <span className="pay-step">4. Hoàn tất</span>
        </div>
      </div>

      <div className="pay-card">
        <div className="pay-qr">
          <img className="pay-qr__img" src={data.qrUrl} alt={`VietQR ${data.orderCode}`} />
          <span className="pay-qr__cap">Quét bằng app ngân hàng bất kỳ</span>
          <div className="pay-status">
            <span className="pay-status__spinner" aria-hidden="true" />
            <span>Đang chờ ngân hàng xác nhận...</span>
          </div>
        </div>

        <div>
          <ul className="pay-info">
            <li><span>Ngân hàng</span><strong>{data.bankId}</strong></li>
            <li><span>Số tài khoản</span><strong>{data.accountNo}</strong></li>
            <li><span>Chủ tài khoản</span><strong>{data.accountName}</strong></li>
            <li><span>Số tiền chính xác</span><strong style={{ color: '#e0588d' }}>{formatVnd(data.amount)}</strong></li>
            <li><span>Nội dung chuyển khoản</span><strong style={{ fontFamily: 'monospace' }}>{data.transferContent}</strong></li>
          </ul>
        </div>
      </div>
    </section>
  );
}
