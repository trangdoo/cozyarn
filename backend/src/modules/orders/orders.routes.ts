import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { OrdersService, VALID_ORDER_STATUSES } from './orders.service';

const PreviewSchema = z.object({
  discountCode: z.string().max(40).optional(),
});

const PlaceOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerPhone: z.string().trim().min(8).max(30),
  province: z.string().trim().min(2).max(80),
  district: z.string().trim().min(1).max(80),
  addressLine: z.string().trim().min(4).max(300),
  paymentMethod: z.enum(['cod', 'bank', 'momo']),
  discountCode: z.string().max(40).optional(),
  note: z.string().max(500).optional(),
});

const CancelSchema = z.object({
  reason: z.string().max(500).optional(),
});

const AdminStatusSchema = z.object({
  status: z.enum(VALID_ORDER_STATUSES),
  note: z.string().max(500).optional(),
});

export function createOrdersRouter(service = new OrdersService()): Router {
  const router = Router();

  router.post('/checkout/preview', requireAuth, validate({ body: PreviewSchema }), async (req, res, next) => {
    try {
      res.json(await service.previewCheckout(req.user!.id, req.body.discountCode));
    } catch (err) {
      next(err);
    }
  });

  router.post('/', requireAuth, validate({ body: PlaceOrderSchema }), async (req, res, next) => {
    try {
      const idempotencyKey = req.header('idempotency-key') || undefined;
      const order = await service.placeOrder(req.user!.id, { ...req.body, idempotencyKey });
      res.status(201).json(order);
    } catch (err) {
      next(err);
    }
  });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      res.json(await service.listMyOrders(req.user!.id));
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', requireAuth, async (req, res, next) => {
    try {
      res.json(await service.getMyOrder(req.user!.id, String(req.params.id)));
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/cancel', requireAuth, validate({ body: CancelSchema }), async (req, res, next) => {
    try {
      res.json(await service.cancelMyOrder(req.user!.id, String(req.params.id), req.body.reason));
    } catch (err) {
      next(err);
    }
  });

  router.patch(
    '/admin/:id/status',
    requireAuth,
    requireRole('admin'),
    validate({ body: AdminStatusSchema }),
    async (req, res, next) => {
      try {
        res.json(await service.adminUpdateStatus(String(req.params.id), req.body.status, req.body.note));
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
