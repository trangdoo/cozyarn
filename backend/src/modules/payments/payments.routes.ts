import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import { PaymentsService, SepayPayload } from './payments.service';

export function createPaymentsRouter(service = new PaymentsService()): Router {
  const router = Router();

  router.get('/orders/:id/payment', requireAuth, async (req, res, next) => {
    try {
      res.json(await service.getOrderPayment(req.user!.id, String(req.params.id)));
    } catch (err) {
      next(err);
    }
  });

  router.post('/webhooks/sepay', async (req, res, next) => {
    try {
      const result = await service.handleSepayWebhook(
        req.header('authorization'),
        req.body as SepayPayload | undefined,
        JSON.stringify(req.body ?? {}),
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
