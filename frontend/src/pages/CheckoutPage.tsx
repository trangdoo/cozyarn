import { useQueryClient } from '@tanstack/react-query';
import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatVnd } from '@cozyarn/contracts';
import { useAuth } from '@/app/providers';
import { httpRequest } from '@/lib/http';

interface PreviewDto {
  subtotal: number;
  shippingFee: number;
  discount: number;
  code: string | null;
  total: number;
  itemCount: number;
}

export function CheckoutPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, authReady } = useAuth();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [province, setProvince] = useState('Hà Nội');
  const [district, setDistrict] = useState('Nam Từ Liêm');
  const [addressLine, setAddressLine] = useState('');
  const [note, setNote] = useState('');
  const [discountCode, setDiscountCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'bank'>('cod');
  const [preview, setPreview] = useState<PreviewDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadPreview = async (code?: string) => {
    setError(null);
    try {
      const data = await httpRequest<PreviewDto>('/orders/checkout/preview', {
        method: 'POST',
        body: JSON.stringify({ discountCode: code || undefined }),
      });
      setPreview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tính tạm tính.');
    }
  };

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      navigate('/login');
      return;
    }
    setCustomerName(user.name);
    if (user.phone) setCustomerPhone(user.phone);
    void loadPreview();
  }, [authReady, user, navigate]);

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const idempotencyKey = crypto.randomUUID();
      const order = await httpRequest<{ id: string; paymentMethod: string }>('/orders', {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({
          customerName,
          customerPhone,
          province,
          district,
          addressLine,
          paymentMethod,
          discountCode: discountCode.trim() || undefined,
          note: note.trim() || undefined,
        }),
      });
      await queryClient.invalidateQueries({ queryKey: ['cart'] });
      if (order.paymentMethod === 'bank') {
        navigate(`/thanh-toan/quet-qr/${order.id}`);
      } else {
        navigate(`/dat-hang-thanh-cong/${order.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đặt hàng thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section style={{ maxWidth: 1120, margin: '36px auto 72px', padding: '0 24px' }}>
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 20 }}>Thanh toán CozyYarn</h1>

      {error && <div className="auth-alert" style={{ marginBottom: 18 }}>{error}</div>}

      <form
        onSubmit={handlePlaceOrder}
        style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 360px', gap: 24, alignItems: 'start' }}
      >
        <div
          style={{
            background: '#fff',
            border: '1px solid #f5d6e3',
            borderRadius: 24,
            padding: 28,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>Thông tin giao hàng</h2>
          <div className="cf-row">
            <input
              type="text"
              required
              placeholder="Họ tên người nhận"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="cf-input"
            />
            <input
              type="tel"
              required
              placeholder="Số điện thoại"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="cf-input"
            />
          </div>
          <div className="cf-row">
            <input
              type="text"
              required
              placeholder="Tỉnh / Thành phố"
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              className="cf-input"
            />
            <input
              type="text"
              required
              placeholder="Quận / Huyện"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="cf-input"
            />
          </div>
          <input
            type="text"
            required
            placeholder="Số nhà, đường, phường/xã..."
            value={addressLine}
            onChange={(e) => setAddressLine(e.target.value)}
            className="cf-input cf-input--full"
          />
          <textarea
            placeholder="Ghi chú giao hàng (tùy chọn)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="cf-textarea"
            style={{ minHeight: 80 }}
          />

          <h2 style={{ fontSize: 18, fontWeight: 800, margin: '10px 0 0' }}>Phương thức thanh toán</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label
              style={{
                border: paymentMethod === 'cod' ? '2px solid #e0588d' : '1px solid #f5d6e3',
                borderRadius: 16,
                padding: 14,
                cursor: 'pointer',
                background: paymentMethod === 'cod' ? '#fff7fb' : '#fff',
              }}
            >
              <input
                type="radio"
                checked={paymentMethod === 'cod'}
                onChange={() => setPaymentMethod('cod')}
              />{' '}
              <strong>COD (Thanh toán khi nhận hàng)</strong>
            </label>
            <label
              style={{
                border: paymentMethod === 'bank' ? '2px solid #e0588d' : '1px solid #f5d6e3',
                borderRadius: 16,
                padding: 14,
                cursor: 'pointer',
                background: paymentMethod === 'bank' ? '#fff7fb' : '#fff',
              }}
            >
              <input
                type="radio"
                checked={paymentMethod === 'bank'}
                onChange={() => setPaymentMethod('bank')}
              />{' '}
              <strong>Chuyển khoản VietQR (SePay)</strong>
            </label>
          </div>
        </div>

        <aside
          style={{
            background: '#fff',
            border: '1px solid #f5d6e3',
            borderRadius: 24,
            padding: 24,
          }}
        >
          <h2 style={{ fontSize: 18, fontWeight: 800, marginTop: 0 }}>Mã giảm giá &amp; Tổng tiền</h2>
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <input
              type="text"
              placeholder="COZY10 / FREESHIP25"
              value={discountCode}
              onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
              className="cf-input"
              style={{ flex: 1, padding: '8px 12px' }}
            />
            <button
              type="button"
              onClick={() => loadPreview(discountCode)}
              className="cart-btn cart-btn--ghost"
            >
              Áp dụng
            </button>
          </div>

          {preview && (
            <div style={{ fontSize: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Tạm tính ({preview.itemCount} SP)</span>
                <strong>{formatVnd(preview.subtotal)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Phí vận chuyển</span>
                <strong>{preview.shippingFee === 0 ? 'Miễn phí' : formatVnd(preview.shippingFee)}</strong>
              </div>
              {preview.discount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#2d8a6e' }}>
                  <span>Giảm giá ({preview.code})</span>
                  <strong>−{formatVnd(preview.discount)}</strong>
                </div>
              )}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  borderTop: '1px dashed #f5d6e3',
                  paddingTop: 12,
                  fontSize: 18,
                }}
              >
                <strong>Tổng cộng</strong>
                <strong style={{ color: '#e0588d' }}>{formatVnd(preview.total)}</strong>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !preview}
            className="cart-btn cart-btn--primary"
            style={{ width: '100%', marginTop: 20 }}
          >
            {submitting ? 'Đang xử lý...' : 'Xác nhận đặt hàng'}
          </button>
        </aside>
      </form>
    </section>
  );
}
