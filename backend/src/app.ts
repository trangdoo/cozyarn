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

  app.use('/api/v1', apiV1);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
