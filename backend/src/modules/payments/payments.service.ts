import crypto from 'crypto';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { env } from '../../config/env';
import { getPool } from '../../database/pool';
import { withTransaction } from '../../database/transaction';
import { NotFoundError, UnauthorizedError } from '../../shared/errors';

export interface SepayPayload {
  id?: string | number;
  gateway?: string;
  transactionDate?: string;
  accountNumber?: string;
  subAccount?: string;
  code?: string;
  content?: string;
  transferType?: 'in' | 'out' | string;
  transferAmount?: number | string;
  accumulated?: number | string;
  referenceCode?: string;
}

export function verifySepayApiKey(authHeader: string | undefined, expectedKey: string): boolean {
  const expected = expectedKey.trim();
  if (!expected) return false;
  const match = (authHeader || '').match(/^Apikey\s+(.+)$/i);
  if (!match) return false;

  const provided = match[1].trim();
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(provided, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function extractSepayOrderId(payload: SepayPayload): string | null {
  for (const field of [payload.code, payload.content]) {
    const val = String(field ?? '');
    const m = val.match(/DH(\d+)/i);
    if (m) return m[1];
  }
  const code = String(payload.code ?? '').trim();
  if (/^\d+$/.test(code)) return code;
  return null;
}

export function classifySepayMatch(
  order: { payment_status: string; payment_method: string; status: string; total_amount: number } | null,
  transferType: string | undefined,
  amount: number,
): { action: 'settle' | 'already_paid' | 'manual_review' | 'ignore'; note: string } {
  if (transferType !== 'in') {
    return { action: 'ignore', note: 'Outgoing transfer ignored' };
  }
  if (!order) {
    return { action: 'manual_review', note: 'Order not found' };
  }
  if (order.payment_status === 'paid') {
    return { action: 'already_paid', note: 'Order already paid' };
  }
  if (order.payment_method !== 'bank' && order.payment_method !== 'momo') {
    return { action: 'manual_review', note: `Order payment_method is ${order.payment_method}` };
  }
  if (order.status === 'cancelled' || order.status === 'returned') {
    return { action: 'manual_review', note: `Payment received for ${order.status} order` };
  }
  const expected = Math.round(Number(order.total_amount));
  if (amount < expected) {
    return { action: 'manual_review', note: `Underpayment: expected ${expected}, received ${amount}` };
  }
  if (amount > expected) {
    return { action: 'manual_review', note: `Overpayment (ADR-003): expected ${expected}, received ${amount}` };
  }
  return { action: 'settle', note: 'Exact amount matched' };
}

export class PaymentsService {
  async getOrderPayment(userId: string, orderId: string) {
    const [rows] = await getPool().execute<RowDataPacket[]>(
      'SELECT id, total_amount, payment_method, payment_status, status, paid_at FROM orders WHERE id = ? AND user_id = ? LIMIT 1',
      [orderId, userId],
    );
    const order = rows[0];
    if (!order) throw new NotFoundError('Không tìm thấy đơn hàng.');

    const amount = Math.round(Number(order.total_amount));
    const transferContent = `DH${order.id}`;
    const qrUrl = `https://img.vietqr.io/image/${encodeURIComponent(env.VIETQR_BANK_ID)}-${encodeURIComponent(env.VIETQR_ACCOUNT_NO)}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(transferContent)}&accountName=${encodeURIComponent(env.VIETQR_ACCOUNT_NAME)}`;

    return {
      orderId: String(order.id),
      orderCode: transferContent,
      amount,
      bankId: env.VIETQR_BANK_ID,
      accountNo: env.VIETQR_ACCOUNT_NO,
      accountName: env.VIETQR_ACCOUNT_NAME,
      transferContent,
      qrUrl,
      paymentMethod: String(order.payment_method),
      paymentStatus: String(order.payment_status),
      orderStatus: String(order.status),
      paid: order.payment_status === 'paid',
      paidAt: order.paid_at,
    };
  }

  async handleSepayWebhook(
    authHeader: string | undefined,
    payload: SepayPayload | undefined,
    rawBody: string,
  ): Promise<{ success: boolean; status: string; message?: string }> {
    if (!verifySepayApiKey(authHeader, env.SEPAY_API_KEY)) {
      throw new UnauthorizedError('Invalid SePay API key');
    }
    if (!payload || Object.keys(payload).length === 0) {
      return { success: true, status: 'pong', message: 'pong' };
    }
    if (payload.id === undefined || payload.id === null || String(payload.id).trim() === '') {
      return { success: true, status: 'accepted', message: 'no transaction id' };
    }

    const sepayId = String(payload.id);
    const amount = Math.max(0, Math.round(Number(payload.transferAmount ?? 0)));

    return withTransaction(async (conn) => {
      const [existingRows] = await conn.execute<RowDataPacket[]>(
        'SELECT id, reconciliation_status FROM transactions WHERE sepay_id = ? FOR UPDATE',
        [sepayId],
      );

      let txId: string;
      if (existingRows[0]) {
        txId = String(existingRows[0].id);
        if (existingRows[0].reconciliation_status === 'matched') {
          return { success: true, status: 'duplicate_matched' };
        }
      } else {
        const [ins] = await conn.execute<ResultSetHeader>(
          `INSERT INTO transactions
            (sepay_id, gateway, transaction_date, account_number, sub_account, code,
             amount_in, amount_out, accumulated, content, reference_code, body, reconciliation_status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unmatched')`,
          [
            sepayId,
            payload.gateway ?? '',
            payload.transactionDate ? new Date(payload.transactionDate) : new Date(),
            payload.accountNumber ?? null,
            payload.subAccount ?? null,
            payload.code ?? null,
            payload.transferType === 'in' ? amount : 0,
            payload.transferType === 'out' ? amount : 0,
            Math.round(Number(payload.accumulated ?? 0)),
            payload.content ?? null,
            payload.referenceCode ?? null,
            rawBody,
          ],
        );
        txId = String(ins.insertId);
      }

      const orderId = extractSepayOrderId(payload);
      let order: RowDataPacket | null = null;
      if (orderId) {
        const [oRows] = await conn.execute<RowDataPacket[]>(
          'SELECT id, user_id, payment_status, payment_method, status, total_amount FROM orders WHERE id = ? FOR UPDATE',
          [orderId],
        );
        order = oRows[0] ?? null;
      }

      const decision = classifySepayMatch(
        order
          ? {
              payment_status: String(order.payment_status),
              payment_method: String(order.payment_method),
              status: String(order.status),
              total_amount: Number(order.total_amount),
            }
          : null,
        payload.transferType,
        amount,
      );

      if (decision.action === 'settle' && order) {
        await conn.execute(
          `UPDATE orders
           SET payment_status = 'paid', paid_at = NOW(), matched_transaction_id = ?
           WHERE id = ? AND payment_status <> 'paid'`,
          [txId, order.id],
        );
        await conn.execute(
          `UPDATE transactions SET reconciliation_status = 'matched', reconciliation_note = ? WHERE id = ?`,
          [decision.note, txId],
        );
        await conn.execute(
          `INSERT INTO outbox_jobs (job_type, dedupe_key, payload)
           VALUES ('payment.settled', ?, ?)
           ON DUPLICATE KEY UPDATE id = id`,
          [
            `payment_settled_${order.id}`,
            JSON.stringify({
              orderId: String(order.id),
              userId: String(order.user_id),
              amount,
              transactionId: txId,
            }),
          ],
        );
        return { success: true, status: 'matched' };
      }

      const statusLabel = decision.action === 'ignore' ? 'ignored' : decision.action;
      await conn.execute(
        'UPDATE transactions SET reconciliation_status = ?, reconciliation_note = ? WHERE id = ?',
        [statusLabel, decision.note, txId],
      );
      return { success: true, status: statusLabel, message: decision.note };
    });
  }
}
