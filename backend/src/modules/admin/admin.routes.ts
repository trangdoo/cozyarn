import { Router } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { getPool } from '../../database/pool';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { BadRequestError, NotFoundError } from '../../shared/errors';

/**
 * Chống Spreadsheet Formula Injection (CSV Injection) theo Plan C P6:
 * Các ô bắt đầu bằng =, +, -, @, \t, \r được thêm dấu nháy đơn ở đầu.
 */
export function sanitizeCsvCell(val: unknown): string {
  const raw = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function toCsv(headers: string[], rows: Array<Record<string, unknown>>): string {
  const lines = [headers.map(sanitizeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => sanitizeCsvCell(row[h])).join(','));
  }
  return lines.join('\n');
}

const CreateCouponSchema = z.object({
  code: z.string().trim().min(2).max(40),
  type: z.enum(['percent', 'fixed']),
  value: z.coerce.number().int().min(1),
  minOrder: z.coerce.number().int().min(0).default(0),
  maxUses: z.coerce.number().int().min(1).optional().nullable(),
});

export function createAdminRouter(): Router {
  const router = Router();
  router.use(requireAuth, requireRole('admin'));

  // 1. Dashboard Analytics (ADR-004: doanh số chính thức chỉ tính status = 'received')
  router.get('/dashboard', async (_req, res, next) => {
    try {
      const pool = getPool();
      const [[salesRow]] = await pool.execute<RowDataPacket[]>(`
        SELECT
          COALESCE(SUM(CASE WHEN status = 'received' THEN total_amount ELSE 0 END), 0) AS completed_revenue,
          COALESCE(SUM(CASE WHEN status IN ('pending','placed','confirmed','shipping','delivered','return_requested') THEN total_amount ELSE 0 END), 0) AS pending_revenue,
          COUNT(*) AS total_orders,
          SUM(CASE WHEN status = 'pending' OR status = 'placed' THEN 1 ELSE 0 END) AS pending_orders
        FROM orders
      `);
      const [[userRow]] = await pool.execute<RowDataPacket[]>(
        'SELECT COUNT(*) AS total_users FROM users',
      );
      const [[prodRow]] = await pool.execute<RowDataPacket[]>(
        'SELECT COUNT(*) AS total_products, SUM(CASE WHEN stock_quantity <= 5 THEN 1 ELSE 0 END) AS low_stock FROM products',
      );
      const [topProducts] = await pool.execute<RowDataPacket[]>(`
        SELECT oi.product_id, oi.name, SUM(oi.quantity) AS sold_qty, SUM(oi.quantity * oi.price) AS revenue
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        WHERE o.status = 'received'
        GROUP BY oi.product_id, oi.name
        ORDER BY sold_qty DESC
        LIMIT 5
      `);

      res.json({
        completedRevenue: Number(salesRow?.completed_revenue ?? 0),
        pendingRevenue: Number(salesRow?.pending_revenue ?? 0),
        totalOrders: Number(salesRow?.total_orders ?? 0),
        pendingOrders: Number(salesRow?.pending_orders ?? 0),
        totalUsers: Number(userRow?.total_users ?? 0),
        totalProducts: Number(prodRow?.total_products ?? 0),
        lowStockCount: Number(prodRow?.low_stock ?? 0),
        topProducts: topProducts.map((r) => ({
          productId: r.product_id ? String(r.product_id) : null,
          name: String(r.name ?? ''),
          soldQty: Number(r.sold_qty ?? 0),
          revenue: Number(r.revenue ?? 0),
        })),
      });
    } catch (err) {
      next(err);
    }
  });

  // 2. Orders list & CSV/JSON export
  router.get('/orders', async (req, res, next) => {
    try {
      const status = typeof req.query.status === 'string' ? req.query.status : undefined;
      const where = status ? 'WHERE o.status = ?' : '';
      const params = status ? [status] : [];
      const [rows] = await getPool().execute<RowDataPacket[]>(
        `SELECT o.id, o.customer_name, o.customer_phone, o.total_amount, o.payment_method,
                o.payment_status, o.status, o.created_at, u.email AS user_email
         FROM orders o
         LEFT JOIN users u ON u.id = o.user_id
         ${where}
         ORDER BY o.created_at DESC, o.id DESC
         LIMIT 200`,
        params,
      );
      res.json(
        rows.map((r) => ({
          id: String(r.id),
          orderCode: `DH${r.id}`,
          customerName: r.customer_name,
          customerPhone: r.customer_phone,
          userEmail: r.user_email,
          totalAmount: Number(r.total_amount),
          paymentMethod: r.payment_method,
          paymentStatus: r.payment_status,
          status: r.status,
          createdAt: r.created_at,
        })),
      );
    } catch (err) {
      next(err);
    }
  });

  router.get('/orders/export', async (req, res, next) => {
    try {
      const format = req.query.format === 'json' ? 'json' : 'csv';
      const [rows] = await getPool().execute<RowDataPacket[]>(
        `SELECT id, customer_name, customer_phone, total_amount, payment_method, payment_status, status, created_at
         FROM orders ORDER BY id DESC LIMIT 1000`,
      );
      if (format === 'json') {
        res.setHeader('Content-Disposition', 'attachment; filename="cozyarn-orders.json"');
        res.json(rows);
        return;
      }
      const csv = toCsv(
        ['id', 'customer_name', 'customer_phone', 'total_amount', 'payment_method', 'payment_status', 'status', 'created_at'],
        rows,
      );
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="cozyarn-orders.csv"');
      res.send(csv);
    } catch (err) {
      next(err);
    }
  });

  // 3. Users management
  router.get('/users', async (_req, res, next) => {
    try {
      const [rows] = await getPool().execute<RowDataPacket[]>(
        'SELECT id, name, email, phone, role, status, created_at FROM users ORDER BY id DESC LIMIT 200',
      );
      res.json(
        rows.map((r) => ({
          id: String(r.id),
          name: r.name,
          email: r.email,
          phone: r.phone,
          role: r.role,
          status: r.status,
          createdAt: r.created_at,
        })),
      );
    } catch (err) {
      next(err);
    }
  });

  router.patch('/users/:id/toggle-status', async (req, res, next) => {
    try {
      const targetId = String(req.params.id);
      if (targetId === req.user!.id) {
        throw new BadRequestError('Không thể tự khóa tài khoản của chính mình.');
      }
      const [rows] = await getPool().execute<RowDataPacket[]>(
        'SELECT id, status FROM users WHERE id = ? LIMIT 1',
        [targetId],
      );
      if (!rows[0]) throw new NotFoundError('Không tìm thấy tài khoản.');
      const nextStatus = rows[0].status === 'active' ? 'inactive' : 'active';
      await getPool().execute('UPDATE users SET status = ? WHERE id = ?', [nextStatus, targetId]);
      if (nextStatus === 'inactive') {
        await getPool().execute(
          'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL',
          [targetId],
        );
      }
      res.json({ id: targetId, status: nextStatus });
    } catch (err) {
      next(err);
    }
  });

  // 4. Products export (CSV / JSON / XML)
  router.get('/products/export', async (req, res, next) => {
    try {
      const format = String(req.query.format || 'csv');
      const [rows] = await getPool().execute<RowDataPacket[]>(
        'SELECT id, name, slug, price, stock_quantity, unit, status FROM products ORDER BY id DESC LIMIT 1000',
      );
      if (format === 'json') {
        res.setHeader('Content-Disposition', 'attachment; filename="cozyarn-products.json"');
        res.json(rows);
        return;
      }
      if (format === 'xml') {
        const xmlItems = rows
          .map(
            (r) =>
              `  <product><id>${r.id}</id><name><![CDATA[${String(r.name ?? '')}]]></name><slug>${r.slug}</slug><price>${r.price}</price><stock>${r.stock_quantity}</stock><status>${r.status}</status></product>`,
          )
          .join('\n');
        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="cozyarn-products.xml"');
        res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<products>\n${xmlItems}\n</products>`);
        return;
      }
      const csv = toCsv(['id', 'name', 'slug', 'price', 'stock_quantity', 'unit', 'status'], rows);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="cozyarn-products.csv"');
      res.send(csv);
    } catch (err) {
      next(err);
    }
  });

  // 5. Coupons management
  router.get('/coupons', async (_req, res, next) => {
    try {
      const [rows] = await getPool().execute<RowDataPacket[]>(
        'SELECT * FROM coupons ORDER BY id DESC',
      );
      res.json(
        rows.map((r) => ({
          id: String(r.id),
          code: r.code,
          type: r.type,
          value: Number(r.value),
          minOrder: Number(r.min_order),
          maxUses: r.max_uses !== null ? Number(r.max_uses) : null,
          usedCount: Number(r.used_count),
          active: Boolean(r.active),
        })),
      );
    } catch (err) {
      next(err);
    }
  });

  router.post('/coupons', validate({ body: CreateCouponSchema }), async (req, res, next) => {
    try {
      const b = req.body as z.infer<typeof CreateCouponSchema>;
      const [ins] = await getPool().execute<ResultSetHeader>(
        'INSERT INTO coupons (code, type, `value`, min_order, max_uses, active) VALUES (?, ?, ?, ?, ?, 1)',
        [b.code.toUpperCase(), b.type, b.value, b.minOrder, b.maxUses ?? null],
      );
      res.status(201).json({ id: String(ins.insertId), ...b, code: b.code.toUpperCase() });
    } catch (err) {
      next(err);
    }
  });

  // 6. SePay Transactions & Reconciliation
  router.get('/transactions', async (_req, res, next) => {
    try {
      const [rows] = await getPool().execute<RowDataPacket[]>(
        `SELECT id, sepay_id, gateway, amount_in, amount_out, content, reference_code,
                reconciliation_status, reconciliation_note, created_at
         FROM transactions ORDER BY id DESC LIMIT 200`,
      );
      res.json(
        rows.map((r) => ({
          id: String(r.id),
          sepayId: r.sepay_id,
          gateway: r.gateway,
          amountIn: Number(r.amount_in),
          amountOut: Number(r.amount_out),
          content: r.content,
          reconciliationStatus: r.reconciliation_status,
          reconciliationNote: r.reconciliation_note,
          createdAt: r.created_at,
        })),
      );
    } catch (err) {
      next(err);
    }
  });

  return router;
}
