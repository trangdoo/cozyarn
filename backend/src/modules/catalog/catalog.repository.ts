import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { getPool } from '../../database/pool';

const SORT_ALLOWLIST: Record<string, string> = {
  newest: 'p.created_at DESC, p.id DESC',
  price_asc: 'p.price ASC, p.id DESC',
  price_desc: 'p.price DESC, p.id DESC',
  name_asc: 'p.name ASC, p.id DESC',
};

function parseJsonField<T>(val: unknown): T | null {
  if (val === null || val === undefined) return null;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val) as T;
    } catch {
      return null;
    }
  }
  return val as T;
}

export interface ProductQuery {
  category?: string;
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  page: number;
  limit: number;
  includeInactive?: boolean;
}

export class CatalogRepository {
  async listCategories() {
    const [rows] = await getPool().execute<RowDataPacket[]>(`
      SELECT c.id, c.name, c.slug, c.description, c.tag, c.image,
             COUNT(p.id) AS product_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id AND p.status = 'active'
      GROUP BY c.id
      ORDER BY c.name ASC
    `);
    return rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      slug: String(r.slug),
      description: r.description ? String(r.description) : null,
      tag: r.tag ? String(r.tag) : null,
      image: r.image ? String(r.image) : null,
      productCount: Number(r.product_count ?? 0),
    }));
  }

  async listProducts(query: ProductQuery) {
    const where: string[] = [];
    const params: (string | number)[] = [];

    if (!query.includeInactive) {
      where.push("p.status = 'active'");
    }
    if (query.category) {
      where.push('c.slug = ?');
      params.push(query.category);
    }
    if (query.q?.trim()) {
      const like = `%${query.q.trim()}%`;
      where.push('(p.name LIKE ? OR p.short_desc LIKE ? OR p.description LIKE ? OR p.tag LIKE ?)');
      params.push(like, like, like, like);
    }
    if (query.minPrice !== undefined) {
      where.push('p.price >= ?');
      params.push(query.minPrice);
    }
    if (query.maxPrice !== undefined) {
      where.push('p.price <= ?');
      params.push(query.maxPrice);
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
    const orderSql = SORT_ALLOWLIST[query.sort || 'newest'] ?? SORT_ALLOWLIST.newest;
    const safeLimit = Math.max(1, Math.min(50, Math.trunc(Number(query.limit) || 12)));
    const safePage = Math.max(1, Math.trunc(Number(query.page) || 1));
    const safeOffset = (safePage - 1) * safeLimit;

    const [countRows] = await getPool().execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS total
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${whereSql}`,
      params,
    );
    const total = Number(countRows[0]?.total ?? 0);

    const [rows] = await getPool().execute<RowDataPacket[]>(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${whereSql}
       ORDER BY ${orderSql}
       LIMIT ${safeLimit} OFFSET ${safeOffset}`,
      params,
    );

    return {
      items: rows.map((r) => this.mapProduct(r)),
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    };
  }

  async findProductBySlug(slug: string) {
    const [rows] = await getPool().execute<RowDataPacket[]>(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.slug = ? AND p.status = 'active'
       LIMIT 1`,
      [slug],
    );
    if (!rows[0]) return null;

    const [images] = await getPool().execute<RowDataPacket[]>(
      'SELECT id, image_url, is_primary FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, id ASC',
      [rows[0].id],
    );

    return {
      ...this.mapProduct(rows[0]),
      images: images.map((i) => ({
        id: String(i.id),
        imageUrl: String(i.image_url),
        isPrimary: Boolean(i.is_primary),
      })),
    };
  }

  async createCategory(input: {
    name: string;
    slug: string;
    description?: string | null;
    tag?: string | null;
    image?: string | null;
  }) {
    const [res] = await getPool().execute<ResultSetHeader>(
      'INSERT INTO categories (name, slug, description, tag, image) VALUES (?, ?, ?, ?, ?)',
      [input.name, input.slug, input.description ?? null, input.tag ?? null, input.image ?? null],
    );
    return { id: String(res.insertId), ...input };
  }

  async createProduct(input: {
    categoryId?: string | null;
    name: string;
    slug: string;
    description?: string | null;
    shortDesc?: string | null;
    price: number;
    oldPrice?: number | null;
    stockQuantity?: number;
    unit?: string;
    tag?: string | null;
    thumbnail?: string | null;
    variants?: unknown;
    sizes?: unknown;
    features?: unknown;
    status?: string;
  }) {
    const [res] = await getPool().execute<ResultSetHeader>(
      `INSERT INTO products
        (category_id, name, slug, description, short_desc, price, old_price, stock_quantity, unit, tag, thumbnail, variants, sizes, features, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.categoryId ?? null,
        input.name,
        input.slug,
        input.description ?? null,
        input.shortDesc ?? null,
        input.price,
        input.oldPrice ?? null,
        input.stockQuantity ?? 0,
        input.unit ?? 'cuộn',
        input.tag ?? null,
        input.thumbnail ?? null,
        input.variants !== undefined ? JSON.stringify(input.variants) : null,
        input.sizes !== undefined ? JSON.stringify(input.sizes) : null,
        input.features !== undefined ? JSON.stringify(input.features) : null,
        input.status ?? 'active',
      ],
    );
    return { id: String(res.insertId), ...input };
  }

  async deleteProduct(id: string): Promise<boolean> {
    const [res] = await getPool().execute<ResultSetHeader>('DELETE FROM products WHERE id = ?', [id]);
    return res.affectedRows > 0;
  }

  private mapProduct(r: RowDataPacket) {
    return {
      id: String(r.id),
      categoryId: r.category_id ? String(r.category_id) : null,
      category: r.category_slug
        ? {
            id: String(r.category_id),
            name: String(r.category_name),
            slug: String(r.category_slug),
          }
        : null,
      name: String(r.name),
      slug: String(r.slug),
      description: r.description ? String(r.description) : null,
      shortDesc: r.short_desc ? String(r.short_desc) : null,
      price: Number(r.price),
      oldPrice: r.old_price !== null && r.old_price !== undefined ? Number(r.old_price) : null,
      stockQuantity: Number(r.stock_quantity),
      unit: String(r.unit),
      tag: r.tag ? String(r.tag) : null,
      thumbnail: r.thumbnail ? String(r.thumbnail) : null,
      variants: parseJsonField(r.variants),
      sizes: parseJsonField(r.sizes),
      features: parseJsonField(r.features),
      status: String(r.status),
    };
  }
}
