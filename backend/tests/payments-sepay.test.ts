import {
  classifySepayMatch,
  extractSepayOrderId,
  verifySepayApiKey,
} from '../src/modules/payments/payments.service';

describe('ADR-003 SePay Verification & Reconciliation (P4)', () => {
  it('validates Authorization: Apikey header safely', () => {
    expect(verifySepayApiKey('Apikey my-secret', 'my-secret')).toBe(true);
    expect(verifySepayApiKey('Apikey wrong', 'my-secret')).toBe(false);
    expect(verifySepayApiKey('Bearer my-secret', 'my-secret')).toBe(false);
    expect(verifySepayApiKey('Apikey my-secret', '')).toBe(false);
  });

  it('extracts order ID from DH prefix or numeric code', () => {
    expect(extractSepayOrderId({ content: 'CK DH128 COZYARN' })).toBe('128');
    expect(extractSepayOrderId({ code: 'DH7' })).toBe('7');
    expect(extractSepayOrderId({ code: '99' })).toBe('99');
    expect(extractSepayOrderId({ content: 'khong co ma' })).toBeNull();
  });

  it('only auto-settles exact amount; flags underpayment, overpayment, and cancelled for manual review', () => {
    const baseOrder = {
      payment_status: 'pending',
      payment_method: 'bank',
      status: 'pending',
      total_amount: 135_000,
    };

    expect(classifySepayMatch(baseOrder, 'in', 135_000).action).toBe('settle');
    expect(classifySepayMatch(baseOrder, 'in', 100_000).action).toBe('manual_review');
    expect(classifySepayMatch(baseOrder, 'in', 200_000).action).toBe('manual_review');
    expect(classifySepayMatch({ ...baseOrder, status: 'cancelled' }, 'in', 135_000).action).toBe(
      'manual_review',
    );
    expect(classifySepayMatch({ ...baseOrder, payment_status: 'paid' }, 'in', 135_000).action).toBe(
      'already_paid',
    );
    expect(classifySepayMatch(baseOrder, 'out', 135_000).action).toBe('ignore');
  });
});
