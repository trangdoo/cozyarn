import { z } from 'zod';

export const ApiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  requestId: z.string(),
  fields: z.record(z.array(z.string())).optional(),
});
export type ApiErrorResponse = z.infer<typeof ApiErrorSchema>;

export const HealthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  service: z.string(),
  version: z.string(),
  timestamp: z.string(),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const ReadinessResponseSchema = z.object({
  status: z.enum(['ready', 'not_ready']),
  checks: z.object({
    mysql: z.enum(['ok', 'down']),
  }),
  timestamp: z.string(),
});
export type ReadinessResponse = z.infer<typeof ReadinessResponseSchema>;

export const THEMES = ['cozy', 'mint', 'night'] as const;
export type ThemeName = (typeof THEMES)[number];

export const SUPPORTED_LOCALES = ['vi', 'en', 'ja', 'ko', 'th', 'zh'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export function formatVnd(amountVnd: number): string {
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(amountVnd)} ₫`;
}
