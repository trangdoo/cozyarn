import { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { getPool } from '../../../database/pool';
import { OrdersService, VALID_ORDER_STATUSES } from '../../orders/orders.service';
import { AgentActor, AgentTool, LlmToolDefinition } from '../core/types';

export function buildDomainTools(ordersService = new OrdersService()): AgentTool<any, any>[] {
  return [
    {
      name: 'search_products',
      description: 'Tìm kiếm sản phẩm len sợi, kim móc, kit DIY trong cửa hàng CozyYarn.',
      allowedRoles: ['guest', 'user', 'admin'],
      risk: 'read',
      requiresApproval: false,
      inputSchema: z.object({
        query: z.string().trim().min(1).max(120),
        limit: z.coerce.number().int().min(1).max(10).default(5),
      }),
      jsonParameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Từ khóa tìm sản phẩm' },
          limit: { type: 'integer', default: 5 },
        },
        required: ['query'],
      },
      async execute(args: { query: string; limit: number }) {
        const like = `%${args.query}%`;
        const safeLimit = Math.max(1, Math.min(10, Math.trunc(Number(args.limit) || 5)));
        const [rows] = await getPool().execute<RowDataPacket[]>(
          `SELECT p.id, p.name, p.slug, p.price, p.stock_quantity, p.unit, p.short_desc, c.slug AS category_slug
           FROM products p
           LEFT JOIN categories c ON c.id = p.category_id
           WHERE p.status = 'active' AND (p.name LIKE ? OR p.short_desc LIKE ? OR p.description LIKE ?)
           ORDER BY p.updated_at DESC
           LIMIT ${safeLimit}`,
          [like, like, like],
        );
        return rows.map((r) => ({
          id: String(r.id),
          name: r.name,
          priceVnd: Number(r.price),
          stock: Number(r.stock_quantity),
          unit: r.unit,
          url: `/shop/${r.category_slug || 'len-soi'}/${r.slug}`,
        }));
      },
    },
    {
      name: 'search_knowledge',
      description: 'Tra cứu chính sách đổi trả, vận chuyển và FAQ chính thức của CozyYarn.',
      allowedRoles: ['guest', 'user', 'admin'],
      risk: 'read',
      requiresApproval: false,
      inputSchema: z.object({ query: z.string().trim().min(1).max(120) }),
      jsonParameters: {
        type: 'object',
        properties: { query: { type: 'string' } },
        required: ['query'],
      },
      async execute(args: { query: string }) {
        const like = `%${args.query}%`;
        const [rows] = await getPool().execute<RowDataPacket[]>(
          `SELECT type, slug, title, content_md
           FROM knowledge_documents
           WHERE title LIKE ? OR content_md LIKE ?
           LIMIT 3`,
          [like, like],
        );
        return rows.map((r) => ({
          type: r.type,
          title: r.title,
          content: String(r.content_md).slice(0, 500),
          url: r.type === 'policy' ? `/chinh-sach/${r.slug}` : '/chinh-sach/doi-tra',
        }));
      },
    },
    {
      name: 'lookup_my_orders',
      description: 'Tra cứu danh sách đơn hàng thuộc tài khoản đang đăng nhập.',
      allowedRoles: ['user', 'admin'],
      risk: 'read',
      requiresApproval: false,
      inputSchema: z.object({ limit: z.coerce.number().int().min(1).max(10).default(5) }),
      jsonParameters: {
        type: 'object',
        properties: { limit: { type: 'integer', default: 5 } },
      },
      async execute(args: { limit: number }, actor: AgentActor) {
        if (!actor.userId) return { error: 'Bạn cần đăng nhập để tra cứu đơn hàng.' };
        const safeLimit = Math.max(1, Math.min(10, Math.trunc(Number(args.limit) || 5)));
        const [rows] = await getPool().execute<RowDataPacket[]>(
          `SELECT id, total_amount, payment_method, payment_status, status, created_at
           FROM orders WHERE user_id = ? ORDER BY id DESC LIMIT ${safeLimit}`,
          [actor.userId],
        );
        return rows.map((r) => ({
          orderCode: `DH${r.id}`,
          totalVnd: Number(r.total_amount),
          paymentMethod: r.payment_method,
          paymentStatus: r.payment_status,
          status: r.status,
        }));
      },
    },
    {
      name: 'get_revenue_stats',
      description: 'Admin: Xem báo cáo doanh thu hoàn tất và tổng đơn hàng (SQL tham số hóa).',
      allowedRoles: ['admin'],
      risk: 'read',
      requiresApproval: false,
      inputSchema: z.object({}),
      jsonParameters: { type: 'object', properties: {} },
      async execute() {
        const [[row]] = await getPool().execute<RowDataPacket[]>(`
          SELECT
            COALESCE(SUM(CASE WHEN status = 'received' THEN total_amount ELSE 0 END), 0) AS completed_revenue,
            COUNT(*) AS total_orders
          FROM orders
        `);
        return {
          completedRevenueVnd: Number(row?.completed_revenue ?? 0),
          totalOrders: Number(row?.total_orders ?? 0),
        };
      },
    },
    {
      name: 'update_product_stock',
      description: 'Admin: Cập nhật số lượng tồn kho sản phẩm (bắt buộc qua HITL Approval Gate).',
      allowedRoles: ['admin'],
      risk: 'write',
      requiresApproval: true,
      inputSchema: z.object({
        productId: z.string().min(1),
        stockQuantity: z.coerce.number().int().min(0).max(100000),
      }),
      jsonParameters: {
        type: 'object',
        properties: {
          productId: { type: 'string' },
          stockQuantity: { type: 'integer' },
        },
        required: ['productId', 'stockQuantity'],
      },
      preview: (args: { productId: string; stockQuantity: number }) =>
        `Cập nhật tồn kho sản phẩm #${args.productId} thành ${args.stockQuantity}`,
      async execute(args: { productId: string; stockQuantity: number }) {
        await getPool().execute('UPDATE products SET stock_quantity = ? WHERE id = ?', [
          args.stockQuantity,
          args.productId,
        ]);
        return { ok: true, productId: args.productId, stockQuantity: args.stockQuantity };
      },
    },
    {
      name: 'update_order_status',
      description: 'Admin: Cập nhật trạng thái đơn hàng (bắt buộc qua HITL Approval Gate).',
      allowedRoles: ['admin'],
      risk: 'write',
      requiresApproval: true,
      inputSchema: z.object({
        orderId: z.string().min(1),
        status: z.enum(VALID_ORDER_STATUSES),
        note: z.string().max(300).optional(),
      }),
      jsonParameters: {
        type: 'object',
        properties: {
          orderId: { type: 'string' },
          status: { type: 'string', enum: [...VALID_ORDER_STATUSES] },
          note: { type: 'string' },
        },
        required: ['orderId', 'status'],
      },
      preview: (args: { orderId: string; status: string }) =>
        `Chuyển trạng thái đơn #DH${args.orderId} sang "${args.status}"`,
      async execute(args: { orderId: string; status: (typeof VALID_ORDER_STATUSES)[number]; note?: string }) {
        return ordersService.adminUpdateStatus(args.orderId, args.status, args.note);
      },
    },
  ];
}

export class ToolRegistry {
  private readonly map = new Map<string, AgentTool<any, any>>();

  constructor(tools: AgentTool<any, any>[] = buildDomainTools()) {
    for (const t of tools) {
      this.map.set(t.name, t);
    }
  }

  get(name: string): AgentTool<any, any> | undefined {
    return this.map.get(name);
  }

  forRole(role: AgentActor['role']): AgentTool<any, any>[] {
    return [...this.map.values()].filter((t) => t.allowedRoles.includes(role));
  }

  toLlmTools(role: AgentActor['role']): LlmToolDefinition[] {
    return this.forRole(role).map((t) => ({
      type: 'function',
      function: {
        name: t.name,
        description: t.description,
        parameters: t.jsonParameters,
      },
    }));
  }
}
