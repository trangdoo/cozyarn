import { Router } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { getPool } from '../../database/pool';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { BadRequestError, NotFoundError } from '../../shared/errors';

const CreateReviewSchema = z.object({
  orderId: z.string().min(1),
  itemKey: z.string().min(1).max(255),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().max(2000).optional(),
});

export function createReviewsRouter(): Router {
  const router = Router();

  router.get('/product/:slug', async (req, res, next) => {
    try {
      const [rows] = await getPool().execute<RowDataPacket[]>(
        `SELECT r.id, r.rating, r.comment, r.admin_reply, r.variant, r.size, r.created_at,
                u.name AS user_name
         FROM reviews r
         JOIN users u ON u.id = r.user_id
         WHERE r.product_slug = ?
         ORDER BY r.created_at DESC`,
        [req.params.slug],
      );
      res.json(
        rows.map((r) => ({
          id: String(r.id),
          userName: String(r.user_name),
          rating: Number(r.rating),
          comment: r.comment,
          adminReply: r.admin_reply,
          variant: r.variant,
          size: r.size,
          createdAt: r.created_at,
        })),
      );
    } catch (err) {
      next(err);
    }
  });

  router.post('/', requireAuth, validate({ body: CreateReviewSchema }), async (req, res, next) => {
    try {
      const { orderId, itemKey, rating, comment } = req.body as z.infer<typeof CreateReviewSchema>;
      const [itemRows] = await getPool().execute<RowDataPacket[]>(
        `SELECT oi.product_id, oi.category_slug, oi.product_slug, oi.name, oi.image, oi.variant, oi.size, o.status
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         WHERE o.id = ? AND o.user_id = ? AND oi.item_key = ?
         LIMIT 1`,
        [orderId, req.user!.id, itemKey],
      );
      const item = itemRows[0];
      if (!item) throw new NotFoundError('Không tìm thấy sản phẩm trong đơn hàng của bạn.');
      if (item.status !== 'received' && item.status !== 'delivered') {
        throw new BadRequestError('Chỉ có thể đánh giá sau khi đơn hàng đã được giao.');
      }

      const [ins] = await getPool().execute<ResultSetHeader>(
        `INSERT INTO reviews
          (user_id, order_id, product_id, item_key, product_category, product_slug, product_name, product_image, variant, size, rating, comment)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE rating = VALUES(rating), comment = VALUES(comment)`,
        [
          req.user!.id,
          orderId,
          item.product_id,
          itemKey,
          item.category_slug,
          item.product_slug,
          item.name,
          item.image,
          item.variant,
          item.size,
          rating,
          comment ?? null,
        ],
      );
      res.status(201).json({ id: String(ins.insertId), orderId, itemKey, rating, comment: comment ?? null });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
