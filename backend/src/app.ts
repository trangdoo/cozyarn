import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { Express } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { pingDatabase } from './database/pool';
import { openApiSpec } from './docs/openapi';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import { requestIdMiddleware } from './middleware/request-id';
import { createAdminRouter } from './modules/admin/admin.routes';
import { createAgentRouter } from './modules/ai-agent/agent.routes';
import { createAuthRouter } from './modules/auth/auth.routes';
import { createBlogRouter } from './modules/blog/blog.routes';
import { createCartRouter } from './modules/cart/cart.routes';
import { createCatalogRouter } from './modules/catalog/catalog.routes';
import { createChatRouter } from './modules/chat/chat.routes';
import { createNotificationsRouter } from './modules/notifications/notifications.routes';
import { createOrdersRouter } from './modules/orders/orders.routes';
import { createPaymentsRouter } from './modules/payments/payments.routes';
import { createReviewsRouter } from './modules/reviews/reviews.routes';
import { createSettingsRouter } from './modules/settings/settings.routes';

export interface CreateAppOptions {
  checkDb?: () => Promise<boolean>;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();
  const checkDb = options.checkDb ?? pingDatabase;

  app.disable('x-powered-by');
  app.use(helmet());

  if (env.NODE_ENV !== 'production') {
    app.use(
      cors({
        origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
        credentials: true,
      }),
    );
  }

  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use(requestIdMiddleware);

  const apiV1 = express.Router();

  apiV1.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'cozyarn-api',
      version: '3.0.0',
      timestamp: new Date().toISOString(),
    });
  });

  apiV1.get('/ready', async (_req, res) => {
    const mysqlOk = await checkDb();
    res.status(mysqlOk ? 200 : 503).json({
      status: mysqlOk ? 'ready' : 'not_ready',
      checks: {
        mysql: mysqlOk ? 'ok' : 'down',
      },
      timestamp: new Date().toISOString(),
    });
  });

  apiV1.get('/openapi.json', (_req, res) => {
    res.json(openApiSpec);
  });
  apiV1.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  // P3 & P4 Business Modules
  apiV1.use('/auth', createAuthRouter());
  apiV1.use('/catalog', createCatalogRouter());
  apiV1.use('/cart', createCartRouter());
  apiV1.use('/orders', createOrdersRouter());
  apiV1.use('/', createPaymentsRouter());
  apiV1.use('/reviews', createReviewsRouter());
  apiV1.use('/blog', createBlogRouter());
  apiV1.use('/threads', createChatRouter());
  apiV1.use('/notifications', createNotificationsRouter());
  apiV1.use('/settings', createSettingsRouter());
  apiV1.use('/agent', createAgentRouter());
  apiV1.use('/admin', createAdminRouter());

  app.use('/api/v1', apiV1);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
