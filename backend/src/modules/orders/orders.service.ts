import crypto from 'crypto';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { getPool } from '../../database/pool';
import { withTransaction } from '../../database/transaction';
import { BadRequestError, ConflictError, NotFoundError } from '../../shared/errors';
import { CouponsService } from '../coupons/coupons.service';

export const FREE_SHIP_THRESHOLD = 500_000;
export const FREE_SHIP_QTY = 10;
export const SHIPPING_FEE = 25_000;

export const VALID_ORDER_STATUSES = [
  'pending',
  'confirmed',
  'shipping',
  'delivered',
  'received',
  'cancelled',
  'return_requested',
  'returned',
] as const;
export type OrderStatusType = (typeof VALID_ORDER_STATUSES)[number];

export function calcShippingFee(subtotal: number, qtySum: number): number {
  return subtotal >= FREE_SHIP_THRESHOLD || qtySum >= FREE_SHIP_QTY ? 0 : SHIPPING_FEE;
}

export interface PlaceOrderInput {
  customerName: string;
  customerPhone: string;
  province: string;
  district: string;
  addressLine: string;
  paymentMethod: 'cod' | 'bank' | 'momo';
  discountCode?: string;
  note?: string;
  idempotencyKey?: string;
}

export class OrdersService {
  constructor(private readonly coupons = new CouponsService()) {}

  async previewCheckout(userId: string, discountCode?: string) {
    const [items] = await getPool().execute<RowDataPacket[]>(
      `SELECT ci.quantity, p.price
       FROM cart_items ci
       JOIN carts c ON c.id = ci.cart_id
       JOIN products p ON p.id = ci.product_id
       WHERE c.user_id = ? AND ci.selected = 1 AND p.status = 'active'`,
      [userId],
    );

    if (items.length === 0) {
      throw new BadRequestError('Chưa có sản phẩm nào được chọn để thanh toán.');
    }

    let subtotal = 0;
    let qtySum = 0;
    for (const it of items) {
      const qty = Number(it.quantity);
      subtotal += Math.round(Number(it.price)) * qty;
      qtySum += qty;
    }

    const shippingFee = calcShippingFee(subtotal, qtySum);
    const evaluated = await this.coupons.evaluatePreview(discountCode, subtotal, shippingFee);

    return {
      subtotal,
      shippingFee,
      discount: evaluated.discount,
      code: evaluated.code,
      total: evaluated.total,
      itemCount: qtySum,
    };
  }

  async placeOrder(userId: string, input: PlaceOrderInput) {
    const idemKey = input.idempotencyKey?.trim();
    const requestHash = crypto
      .createHash('sha256')
      .update(
        JSON.stringify({
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          province: input.province,
          district: input.district,
          addressLine: input.addressLine,
          paymentMethod: input.paymentMethod,
          discountCode: input.discountCode || '',
          note: input.note || '',
        }),
      )
      .digest('hex');

    return withTransaction(async (conn) => {
      // 1. Idempotency check (Plan C Section 5.3)
      if (idemKey) {
        const [idemRows] = await conn.execute<RowDataPacket[]>(
          `SELECT request_hash, response_json
           FROM checkout_idempotency_keys
           WHERE user_id = ? AND idempotency_key = ?
           FOR UPDATE`,
          [userId, idemKey],
        );
        if (idemRows[0]) {
          if (String(idemRows[0].request_hash) !== requestHash) {
            throw new ConflictError('Idempotency key đã được dùng với nội dung đơn hàng khác.');
          }
          const cached = idemRows[0].response_json;
          return typeof cached === 'string' ? JSON.parse(cached) : cached;
        }
      }

      // 2. Lấy selected cart items theo thứ tự product_id ASC (tránh deadlock)
      const [cartItems] = await conn.execute<RowDataPacket[]>(
        `SELECT ci.id AS cart_item_id, ci.cart_id, ci.product_id, ci.variant, ci.size, ci.quantity
         FROM cart_items ci
         JOIN carts c ON c.id = ci.cart_id
         WHERE c.user_id = ? AND ci.selected = 1
         ORDER BY ci.product_id ASC, ci.id ASC`,
        [userId],
      );

      if (cartItems.length === 0) {
        throw new BadRequestError('Chưa có sản phẩm nào được chọn để thanh toán.');
      }

      // 3. Lock product rows theo thứ tự cố định & kiểm tra/trừ tồn kho atomic
      const cartId = String(cartItems[0].cart_id);
      const lockedSnapshots: Array<{
        productId: string;
        categorySlug: string | null;
        productSlug: string;
        name: string;
        image: string | null;
        variant: string | null;
        size: string | null;
        itemKey: string;
        quantity: number;
        price: number;
      }> = [];

      let subtotal = 0;
      let qtySum = 0;

      for (const ci of cartItems) {
        const productId = String(ci.product_id);
        const qty = Number(ci.quantity);

        const [pRows] = await conn.execute<RowDataPacket[]>(
          `SELECT p.id, p.name, p.slug, p.price, p.stock_quantity, p.status, p.thumbnail,
                  c.slug AS category_slug
           FROM products p
           LEFT JOIN categories c ON c.id = p.category_id
           WHERE p.id = ?
           FOR UPDATE`,
          [productId],
        );
        const prod = pRows[0];
        if (!prod || prod.status !== 'active') {
          throw new BadRequestError(`Sản phẩm #${productId} không còn kinh doanh.`);
        }
        if (Number(prod.stock_quantity) < qty) {
          throw new BadRequestError(`Sản phẩm "${prod.name}" không đủ tồn kho.`);
        }

        const [upd] = await conn.execute<ResultSetHeader>(
          'UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ? AND stock_quantity >= ?',
          [qty, productId, qty],
        );
        if (upd.affectedRows === 0) {
          throw new BadRequestError(`Sản phẩm "${prod.name}" vừa hết hàng.`);
        }

        const price = Math.round(Number(prod.price));
        subtotal += price * qty;
        qtySum += qty;

        const variant = ci.variant ? String(ci.variant) : null;
        const size = ci.size ? String(ci.size) : null;
        lockedSnapshots.push({
          productId,
          categorySlug: prod.category_slug ? String(prod.category_slug) : null,
          productSlug: String(prod.slug),
          name: String(prod.name),
          image: prod.thumbnail ? String(prod.thumbnail) : null,
          variant,
          size,
          itemKey: `${productId}:${variant ?? ''}:${size ?? ''}`,
          quantity: qty,
          price,
        });
      }

      // 4. Tính ship & lock coupon
      const shippingFee = calcShippingFee(subtotal, qtySum);
      const coupon = await this.coupons.lockAndEvaluateInTx(
        conn,
        input.discountCode,
        subtotal,
        shippingFee,
      );

      // 5. Tạo order & order_items
      const shippingAddress = `${input.addressLine}, ${input.district}, ${input.province}`;
      const history = [{ from: null, to: 'pending', by: 'user', at: new Date().toISOString() }];

      const [orderRes] = await conn.execute<ResultSetHeader>(
        `INSERT INTO orders
          (user_id, customer_name, customer_phone, province, district, address_line, shipping_address,
           subtotal, shipping_fee, discount, discount_code, total_amount,
           payment_method, payment_status, status, status_history, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'pending', ?, ?)`,
        [
          userId,
          input.customerName.trim(),
          input.customerPhone.trim(),
          input.province.trim(),
          input.district.trim(),
          input.addressLine.trim(),
          shippingAddress,
          subtotal,
          shippingFee,
          coupon.discount,
          coupon.code,
          coupon.total,
          input.paymentMethod,
          JSON.stringify(history),
          input.note?.trim() || null,
        ],
      );

      const orderId = String(orderRes.insertId);

      for (const item of lockedSnapshots) {
        await conn.execute(
          `INSERT INTO order_items
            (order_id, product_id, category_slug, product_slug, name, image, variant, size, item_key, quantity, price)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            orderId,
            item.productId,
            item.categorySlug,
            item.productSlug,
            item.name,
            item.image,
            item.variant,
            item.size,
            item.itemKey,
            item.quantity,
            item.price,
          ],
        );
      }

      // 6. Xóa selected cart items & lưu outbox job trong cùng transaction
      await conn.execute('DELETE FROM cart_items WHERE cart_id = ? AND selected = 1', [cartId]);

      await conn.execute(
        `INSERT INTO outbox_jobs (job_type, dedupe_key, payload)
         VALUES ('order.created', ?, ?)
         ON DUPLICATE KEY UPDATE id = id`,
        [
          `order_created_${orderId}`,
          JSON.stringify({
            orderId,
            userId,
            totalAmount: coupon.total,
            paymentMethod: input.paymentMethod,
          }),
        ],
      );

      const responsePayload = {
        id: orderId,
        orderCode: `DH${orderId}`,
        subtotal,
        shippingFee,
        discount: coupon.discount,
        discountCode: coupon.code,
        totalAmount: coupon.total,
        paymentMethod: input.paymentMethod,
        paymentStatus: 'pending',
        status: 'pending',
        items: lockedSnapshots,
      };

      if (idemKey) {
        await conn.execute(
          `INSERT INTO checkout_idempotency_keys (user_id, idempotency_key, request_hash, order_id, response_json)
           VALUES (?, ?, ?, ?, ?)`,
          [userId, idemKey, requestHash, orderId, JSON.stringify(responsePayload)],
        );
      }

      return responsePayload;
    });
  }

  async listMyOrders(userId: string) {
    const [orders] = await getPool().execute<RowDataPacket[]>(
      'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, id DESC',
      [userId],
    );
    return this.attachItems(orders);
  }

  async getMyOrder(userId: string, orderId: string) {
    const [orders] = await getPool().execute<RowDataPacket[]>(
      'SELECT * FROM orders WHERE id = ? AND user_id = ? LIMIT 1',
      [orderId, userId],
    );
    if (!orders[0]) throw new NotFoundError('Không tìm thấy đơn hàng.');
    const list = await this.attachItems(orders);
    return list[0];
  }

  async cancelMyOrder(userId: string, orderId: string, reason?: string) {
    return withTransaction(async (conn) => {
      const [rows] = await conn.execute<RowDataPacket[]>(
        'SELECT * FROM orders WHERE id = ? AND user_id = ? FOR UPDATE',
        [orderId, userId],
      );
      const order = rows[0];
      if (!order) throw new NotFoundError('Không tìm thấy đơn hàng.');
      if (order.status !== 'pending' && order.status !== 'placed') {
        throw new BadRequestError('Chỉ có thể hủy đơn hàng đang ở trạng thái chờ xác nhận.');
      }

      const [items] = await conn.execute<RowDataPacket[]>(
        'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
        [orderId],
      );
      for (const it of items) {
        if (it.product_id) {
          await conn.execute('UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?', [
            Number(it.quantity),
            String(it.product_id),
          ]);
        }
      }

      const history = this.appendHistory(order.status_history, String(order.status), 'cancelled', 'user', reason);
      await conn.execute(
        `UPDATE orders
         SET status = 'cancelled', cancelled_at = NOW(), cancel_reason = ?, status_history = ?
         WHERE id = ?`,
        [reason || 'Khách hàng hủy đơn', JSON.stringify(history), orderId],
      );

      return { id: String(order.id), status: 'cancelled' };
    });
  }

  async adminUpdateStatus(orderId: string, nextStatus: OrderStatusType, note?: string) {
    return withTransaction(async (conn) => {
      const [rows] = await conn.execute<RowDataPacket[]>(
        'SELECT * FROM orders WHERE id = ? FOR UPDATE',
        [orderId],
      );
      const order = rows[0];
      if (!order) throw new NotFoundError('Không tìm thấy đơn hàng.');

      const currentStatus = String(order.status);
      const shouldRestoreStock =
        (nextStatus === 'cancelled' || nextStatus === 'returned') &&
        currentStatus !== 'cancelled' &&
        currentStatus !== 'returned';

      if (shouldRestoreStock) {
        const [items] = await conn.execute<RowDataPacket[]>(
          'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
          [orderId],
        );
        for (const it of items) {
          if (it.product_id) {
            await conn.execute(
              'UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?',
              [Number(it.quantity), String(it.product_id)],
            );
          }
        }
      }

      const history = this.appendHistory(order.status_history, currentStatus, nextStatus, 'admin', note);
      const tsColumnMap: Partial<Record<OrderStatusType, string>> = {
        confirmed: 'confirmed_at = NOW()',
        shipping: 'shipped_at = NOW()',
        delivered: 'delivered_at = NOW()',
        received: 'received_at = NOW()',
        cancelled: 'cancelled_at = NOW()',
        returned: 'refunded_at = NOW()',
      };
      const tsSql = tsColumnMap[nextStatus] ? `, ${tsColumnMap[nextStatus]}` : '';

      await conn.execute(
        `UPDATE orders SET status = ?, status_history = ?${tsSql} WHERE id = ?`,
        [nextStatus, JSON.stringify(history), orderId],
      );

      return { id: String(order.id), from: currentStatus, status: nextStatus };
    });
  }

  private appendHistory(
    raw: unknown,
    from: string,
    to: string,
    by: string,
    note?: string,
  ): Array<Record<string, unknown>> {
    let arr: Array<Record<string, unknown>> = [];
    if (Array.isArray(raw)) arr = [...raw];
    else if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) arr = parsed;
      } catch {
        arr = [];
      }
    }
    arr.push({ from, to, by, at: new Date().toISOString(), ...(note ? { note } : {}) });
    return arr;
  }

  private async attachItems(orders: RowDataPacket[]) {
    if (orders.length === 0) return [];
    const ids = orders.map((o) => String(o.id));
    const placeholders = ids.map(() => '?').join(',');
    const [items] = await getPool().execute<RowDataPacket[]>(
      `SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`,
      ids,
    );

    const byOrder = new Map<string, RowDataPacket[]>();
    for (const it of items) {
      const oid = String(it.order_id);
      const list = byOrder.get(oid) ?? [];
      list.push(it);
      byOrder.set(oid, list);
    }

    return orders.map((o) => ({
      id: String(o.id),
      orderCode: `DH${o.id}`,
      customerName: o.customer_name,
      customerPhone: o.customer_phone,
      shippingAddress: o.shipping_address,
      subtotal: Number(o.subtotal),
      shippingFee: Number(o.shipping_fee),
      discount: Number(o.discount),
      discountCode: o.discount_code,
      totalAmount: Number(o.total_amount),
      paymentMethod: o.payment_method,
      paymentStatus: o.payment_status,
      status: o.status,
      paidAt: o.paid_at,
      createdAt: o.created_at,
      items: (byOrder.get(String(o.id)) ?? []).map((it) => ({
        id: String(it.id),
        productId: it.product_id ? String(it.product_id) : null,
        name: it.name,
        variant: it.variant,
        size: it.size,
        quantity: Number(it.quantity),
        price: Number(it.price),
      })),
    }));
  }
}
