import { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { getPool } from '../../database/pool';
import { BadRequestError } from '../../shared/errors';

export interface CouponRow {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  min_order: number;
  max_uses: number | null;
  used_count: number;
  active: number;
  expires_at: Date | null;
}

export interface EvaluatedCoupon {
  couponId: string | null;
  code: string | null;
  discount: number;
  total: number;
}

export function evaluateCouponRow(
  coupon: CouponRow | null,
  requestedCode: string,
  subtotal: number,
  shippingFee: number,
): EvaluatedCoupon {
  const baseTotal = subtotal + shippingFee;
  const trimmed = requestedCode.trim().toUpperCase();
  if (!trimmed) {
    return { couponId: null, code: null, discount: 0, total: baseTotal };
  }

  if (!coupon || !coupon.active) {
    throw new BadRequestError(`Mã giảm giá "${trimmed}" không tồn tại hoặc đã tắt.`);
  }
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) {
    throw new BadRequestError(`Mã giảm giá "${trimmed}" đã hết hạn.`);
  }
  if (coupon.max_uses !== null && Number(coupon.used_count) >= Number(coupon.max_uses)) {
    throw new BadRequestError(`Mã giảm giá "${trimmed}" đã hết lượt sử dụng.`);
  }
  const minOrder = Number(coupon.min_order);
  if (subtotal < minOrder) {
    throw new BadRequestError(
      `Đơn hàng tối thiểu ${minOrder.toLocaleString('vi-VN')} ₫ để áp dụng mã "${trimmed}".`,
    );
  }

  const rawDiscount =
    coupon.type === 'percent'
      ? Math.round((subtotal * Math.min(100, Number(coupon.value))) / 100)
      : Number(coupon.value);

  const discount = Math.min(baseTotal, Math.max(0, rawDiscount));
  return {
    couponId: String(coupon.id),
    code: coupon.code,
    discount,
    total: Math.max(0, baseTotal - discount),
  };
}

export class CouponsService {
  async evaluatePreview(
    code: string | undefined,
    subtotal: number,
    shippingFee: number,
  ): Promise<EvaluatedCoupon> {
    const trimmed = (code || '').trim().toUpperCase();
    if (!trimmed) {
      return { couponId: null, code: null, discount: 0, total: subtotal + shippingFee };
    }
    const [rows] = await getPool().execute<RowDataPacket[]>(
      'SELECT * FROM coupons WHERE code = ? LIMIT 1',
      [trimmed],
    );
    return evaluateCouponRow((rows[0] as CouponRow) ?? null, trimmed, subtotal, shippingFee);
  }

  async lockAndEvaluateInTx(
    conn: PoolConnection,
    code: string | undefined,
    subtotal: number,
    shippingFee: number,
  ): Promise<EvaluatedCoupon> {
    const trimmed = (code || '').trim().toUpperCase();
    if (!trimmed) {
      return { couponId: null, code: null, discount: 0, total: subtotal + shippingFee };
    }
    const [rows] = await conn.execute<RowDataPacket[]>(
      'SELECT * FROM coupons WHERE code = ? FOR UPDATE',
      [trimmed],
    );
    const result = evaluateCouponRow((rows[0] as CouponRow) ?? null, trimmed, subtotal, shippingFee);
    if (result.couponId) {
      await conn.execute('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?', [
        result.couponId,
      ]);
    }
    return result;
  }
}
