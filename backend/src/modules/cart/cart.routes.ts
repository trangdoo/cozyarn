import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { CartRepository } from './cart.repository';

const AddCartItemSchema = z.object({
  productId: z.string().min(1),
  variant: z.string().max(80).optional(),
  size: z.string().max(30).optional(),
  quantity: z.coerce.number().int().min(1).max(999).default(1),
});

const UpdateCartItemSchema = z.object({
  quantity: z.coerce.number().int().min(1).max(999).optional(),
  selected: z.boolean().optional(),
});

export function createCartRouter(repo = new CartRepository()): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/', async (req, res, next) => {
    try {
      res.json(await repo.getCart(req.user!.id));
    } catch (err) {
      next(err);
    }
  });

  router.post('/items', validate({ body: AddCartItemSchema }), async (req, res, next) => {
    try {
      res.status(201).json(await repo.addItem(req.user!.id, req.body));
    } catch (err) {
      next(err);
    }
  });

  router.patch('/items/:id', validate({ body: UpdateCartItemSchema }), async (req, res, next) => {
    try {
      res.json(await repo.updateItem(req.user!.id, String(req.params.id), req.body));
    } catch (err) {
      next(err);
    }
  });

  router.delete('/items/:id', async (req, res, next) => {
    try {
      res.json(await repo.removeItem(req.user!.id, String(req.params.id)));
    } catch (err) {
      next(err);
    }
  });

  router.delete('/', async (req, res, next) => {
    try {
      res.json(await repo.clearCart(req.user!.id));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
