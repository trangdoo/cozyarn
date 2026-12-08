import { evaluateCouponRow } from '../src/modules/coupons/coupons.service';
import { calcShippingFee } from '../src/modules/orders/orders.service';
import { BadRequestError } from '../src/shared/errors';

describe('Shipping & Coupon Rules (P4)', () => {
  it('calculates free shipping at >= 500,000 VND or >= 10 items', () => {
    expect(calcShippingFee(200_000, 2)).toBe(25_000);
    expect(calcShippingFee(500_000, 1)).toBe(0);
    expect(calcShippingFee(150_000, 10)).toBe(0);
  });

  it('evaluates percent coupon and enforces min_order & expiry', () => {
    const coupon = {
      id: '1',
      code: 'COZY10',
      type: 'percent' as const,
      value: 10,
      min_order: 100_000,
      max_uses: 10,
      used_count: 2,
      active: 1,
      expires_at: null,
    };

    expect(evaluateCouponRow(coupon, 'cozy10', 200_000, 25_000)).toEqual({
      couponId: '1',
      code: 'COZY10',
      discount: 20_000,
      total: 205_000,
    });

    expect(() => evaluateCouponRow(coupon, 'COZY10', 50_000, 25_000)).toThrow(BadRequestError);

    expect(() =>
      evaluateCouponRow({ ...coupon, expires_at: new Date(Date.now() - 10_000) }, 'COZY10', 200_000, 25_000),
    ).toThrow(BadRequestError);
  });
});
