import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { getPool } from '../../database/pool';
import { BadRequestError, NotFoundError } from '../../shared/errors';

export class CartRepository {
  async getOrCreateCartId(userId: string): Promise<string> {
    const [rows] = await getPool().execute<RowDataPacket[]>(
      'SELECT id FROM carts WHERE user_id = ? LIMIT 1',
      [userId],
    );
    if (rows[0]) return String(rows[0].id);

    const [res] = await getPool().execute<ResultSetHeader>(
      'INSERT INTO carts (user_id) VALUES (?)',
      [userId],
    );
    return String(res.insertId);
  }

  async getCart(userId: string) {
    const cartId = await this.getOrCreateCartId(userId);
    const [rows] = await getPool().execute<RowDataPacket[]>(
      `SELECT ci.id, ci.product_id, ci.variant, ci.size, ci.quantity, ci.selected,
              p.name, p.slug AS product_slug, p.price, p.stock_quantity, p.unit, p.thumbnail,
              c.slug AS category_slug
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE ci.cart_id = ?
       ORDER BY ci.created_at DESC, ci.id DESC`,
      [cartId],
    );

    const items = rows.map((r) => {
      const price = Number(r.price);
      const quantity = Number(r.quantity);
      return {
        id: String(r.id),
        productId: String(r.product_id),
        productSlug: String(r.product_slug),
        categorySlug: r.category_slug ? String(r.category_slug) : 'san-pham',
        name: String(r.name),
        thumbnail: r.thumbnail ? String(r.thumbnail) : null,
        unit: String(r.unit),
        variant: r.variant ? String(r.variant) : null,
        size: r.size ? String(r.size) : null,
        price,
        quantity,
        stockQuantity: Number(r.stock_quantity),
        selected: Boolean(r.selected),
        lineTotal: price * quantity,
      };
    });

    return {
      items,
      totalItems: items.reduce((s, i) => s + i.quantity, 0),
      selectedSubtotal: items.filter((i) => i.selected).reduce((s, i) => s + i.lineTotal, 0),
    };
  }

  async addItem(
    userId: string,
    input: { productId: string; variant?: string; size?: string; quantity: number },
  ) {
    const [pRows] = await getPool().execute<RowDataPacket[]>(
      "SELECT id, price, stock_quantity, unit FROM products WHERE id = ? AND status = 'active' LIMIT 1",
      [input.productId],
    );
    const product = pRows[0];
    if (!product) {
      throw new NotFoundError('Sản phẩm không tồn tại hoặc đã ngừng bán.');
    }
    if (Number(product.stock_quantity) < input.quantity) {
      throw new BadRequestError(`Chỉ còn ${product.stock_quantity} ${product.unit} trong kho.`);
    }

    const cartId = await this.getOrCreateCartId(userId);
    const variant = (input.variant || '').trim();
    const size = (input.size || '').trim();

    await getPool().execute(
      `INSERT INTO cart_items (cart_id, product_id, variant, size, quantity, unit_price, selected)
       VALUES (?, ?, ?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE
         quantity = quantity + VALUES(quantity),
         unit_price = VALUES(unit_price),
         selected = 1`,
      [cartId, input.productId, variant, size, input.quantity, product.price],
    );

    return this.getCart(userId);
  }

  async updateItem(
    userId: string,
    itemId: string,
    input: { quantity?: number; selected?: boolean },
  ) {
    const [rows] = await getPool().execute<RowDataPacket[]>(
      `SELECT ci.id, p.stock_quantity, p.unit
       FROM cart_items ci
       JOIN carts c ON c.id = ci.cart_id
       JOIN products p ON p.id = ci.product_id
       WHERE ci.id = ? AND c.user_id = ?
       LIMIT 1`,
      [itemId, userId],
    );
    const row = rows[0];
    if (!row) throw new NotFoundError('Không tìm thấy sản phẩm trong giỏ hàng.');

    if (input.quantity !== undefined && input.quantity > Number(row.stock_quantity)) {
      throw new BadRequestError(`Chỉ còn ${row.stock_quantity} ${row.unit} trong kho.`);
    }

    const sets: string[] = [];
    const params: (number | string)[] = [];
    if (input.quantity !== undefined) {
      sets.push('quantity = ?');
      params.push(input.quantity);
    }
    if (input.selected !== undefined) {
      sets.push('selected = ?');
      params.push(input.selected ? 1 : 0);
    }
    if (sets.length > 0) {
      await getPool().execute(`UPDATE cart_items SET ${sets.join(', ')} WHERE id = ?`, [
        ...params,
        itemId,
      ]);
    }
    return this.getCart(userId);
  }

  async removeItem(userId: string, itemId: string) {
    const [res] = await getPool().execute<ResultSetHeader>(
      `DELETE ci FROM cart_items ci
       JOIN carts c ON c.id = ci.cart_id
       WHERE ci.id = ? AND c.user_id = ?`,
      [itemId, userId],
    );
    if (res.affectedRows === 0) {
      throw new NotFoundError('Không tìm thấy sản phẩm trong giỏ hàng.');
    }
    return this.getCart(userId);
  }

  async clearCart(userId: string) {
    const cartId = await this.getOrCreateCartId(userId);
    await getPool().execute('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
    return { items: [], totalItems: 0, selectedSubtotal: 0 };
  }
}
