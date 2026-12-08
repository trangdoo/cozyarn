import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { BadRequestError } from '../shared/errors';

interface ValidationSchemas {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

export function validate(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (schemas.body) {
      const parsed = schemas.body.safeParse(req.body);
      if (!parsed.success) {
        return next(
          new BadRequestError(
            'Dữ liệu gửi lên không hợp lệ.',
            parsed.error.flatten().fieldErrors as Record<string, string[]>,
          ),
        );
      }
      req.body = parsed.data;
    }

    if (schemas.query) {
      const parsed = schemas.query.safeParse(req.query);
      if (!parsed.success) {
        return next(
          new BadRequestError(
            'Tham số truy vấn không hợp lệ.',
            parsed.error.flatten().fieldErrors as Record<string, string[]>,
          ),
        );
      }
      req.query = parsed.data;
    }

    if (schemas.params) {
      const parsed = schemas.params.safeParse(req.params);
      if (!parsed.success) {
        return next(
          new BadRequestError(
            'Tham số đường dẫn không hợp lệ.',
            parsed.error.flatten().fieldErrors as Record<string, string[]>,
          ),
        );
      }
      req.params = parsed.data;
    }

    next();
  };
}
