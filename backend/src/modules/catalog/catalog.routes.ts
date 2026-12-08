import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { NotFoundError } from '../../shared/errors';
import { CatalogRepository } from './catalog.repository';

const ProductQuerySchema = z.object({
  category: z.string().optional(),
  q: z.string().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'name_asc']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

const CreateCategorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(150),
  description: z.string().optional().nullable(),
  tag: z.string().max(80).optional().nullable(),
  image: z.string().max(255).optional().nullable(),
});

const CreateProductSchema = z.object({
  categoryId: z.string().optional().nullable(),
  name: z.string().trim().min(2).max(255),
  slug: z.string().trim().min(2).max(255),
  description: z.string().optional().nullable(),
  shortDesc: z.string().max(500).optional().nullable(),
  price: z.coerce.number().min(0),
  oldPrice: z.coerce.number().min(0).optional().nullable(),
  stockQuantity: z.coerce.number().int().min(0).default(0),
  unit: z.string().max(30).default('cuộn'),
  tag: z.string().max(30).optional().nullable(),
  thumbnail: z.string().max(255).optional().nullable(),
  variants: z.unknown().optional(),
  sizes: z.unknown().optional(),
  features: z.unknown().optional(),
  status: z.enum(['active', 'inactive']).default('active'),
});

export function createCatalogRouter(repo = new CatalogRepository()): Router {
  const router = Router();

  router.get('/categories', async (_req, res, next) => {
    try {
      res.json(await repo.listCategories());
    } catch (err) {
      next(err);
    }
  });

  router.get('/products', validate({ query: ProductQuerySchema }), async (req, res, next) => {
    try {
      const q = req.query as unknown as z.infer<typeof ProductQuerySchema>;
      res.json(await repo.listProducts(q));
    } catch (err) {
      next(err);
    }
  });

  router.get('/products/:slug', async (req, res, next) => {
    try {
      const product = await repo.findProductBySlug(req.params.slug);
      if (!product) throw new NotFoundError('Không tìm thấy sản phẩm.');
      res.json(product);
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/admin/categories',
    requireAuth,
    requireRole('admin'),
    validate({ body: CreateCategorySchema }),
    async (req, res, next) => {
      try {
        res.status(201).json(await repo.createCategory(req.body));
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    '/admin/products',
    requireAuth,
    requireRole('admin'),
    validate({ body: CreateProductSchema }),
    async (req, res, next) => {
      try {
        res.status(201).json(await repo.createProduct(req.body));
      } catch (err) {
        next(err);
      }
    },
  );

  router.delete(
    '/admin/products/:id',
    requireAuth,
    requireRole('admin'),
    async (req, res, next) => {
      try {
        const deleted = await repo.deleteProduct(String(req.params.id));
        if (!deleted) throw new NotFoundError('Không tìm thấy sản phẩm.');
        res.json({ ok: true });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
