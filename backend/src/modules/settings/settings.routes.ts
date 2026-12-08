import { Router } from 'express';
import { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { SUPPORTED_LOCALES, THEMES } from '@cozyarn/contracts';
import { getPool } from '../../database/pool';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { BadRequestError } from '../../shared/errors';
import { renderHomeTopBanner, TRUSTED_PLUGINS } from '../plugins/plugins.registry';

const EXCHANGE_RATES = {
  VND: 1,
  USD: 0.00004,
  EUR: 0.000037,
  GBP: 0.000032,
  JPY: 0.006,
  KRW: 0.054,
  THB: 0.0014,
  SGD: 0.000054,
  AUD: 0.000061,
  CNY: 0.00029,
};

function parseVal<T>(raw: unknown, fallback: T): T {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return raw as unknown as T;
    }
  }
  return raw as T;
}

const ThemeSchema = z.object({
  theme: z.enum(THEMES),
});

export function createSettingsRouter(): Router {
  const router = Router();

  router.get('/public', async (_req, res, next) => {
    try {
      const [rows] = await getPool().execute<RowDataPacket[]>(
        "SELECT `group`, `key`, `value` FROM app_settings WHERE `group` IN ('appearance', 'plugins')",
      );
      let activeTheme = 'cozy';
      let enabledPlugins: string[] = ['welcome_banner', 'discount_code'];

      for (const r of rows) {
        if (r.group === 'appearance' && r.key === 'active_theme') {
          activeTheme = parseVal<string>(r.value, 'cozy');
        }
        if (r.group === 'plugins' && r.key === 'enabled') {
          enabledPlugins = parseVal<string[]>(r.value, enabledPlugins);
        }
      }

      res.json({
        activeTheme,
        enabledPlugins,
        plugins: TRUSTED_PLUGINS.map((p) => ({
          ...p,
          enabled: enabledPlugins.includes(p.key),
        })),
        hooks: {
          homeTop: renderHomeTopBanner(enabledPlugins),
        },
        supportedLocales: SUPPORTED_LOCALES,
        exchangeRates: EXCHANGE_RATES,
      });
    } catch (err) {
      next(err);
    }
  });

  router.put(
    '/admin/theme',
    requireAuth,
    requireRole('admin'),
    validate({ body: ThemeSchema }),
    async (req, res, next) => {
      try {
        const { theme } = req.body as z.infer<typeof ThemeSchema>;
        await getPool().execute(
          `INSERT INTO app_settings (\`group\`, \`key\`, \`value\`)
           VALUES ('appearance', 'active_theme', ?)
           ON DUPLICATE KEY UPDATE \`value\` = VALUES(\`value\`)`,
          [JSON.stringify(theme)],
        );
        res.json({ activeTheme: theme });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    '/admin/plugins/:key/toggle',
    requireAuth,
    requireRole('admin'),
    async (req, res, next) => {
      try {
        const key = String(req.params.key);
        if (!TRUSTED_PLUGINS.some((p) => p.key === key)) {
          throw new BadRequestError(`Plugin "${key}" không nằm trong danh sách tin cậy.`);
        }

        const [rows] = await getPool().execute<RowDataPacket[]>(
          "SELECT `value` FROM app_settings WHERE `group` = 'plugins' AND `key` = 'enabled' LIMIT 1",
        );
        const current = rows[0]
          ? parseVal<string[]>(rows[0].value, ['welcome_banner', 'discount_code'])
          : ['welcome_banner', 'discount_code'];

        const nextEnabled = current.includes(key)
          ? current.filter((k) => k !== key)
          : [...current, key];

        await getPool().execute(
          `INSERT INTO app_settings (\`group\`, \`key\`, \`value\`)
           VALUES ('plugins', 'enabled', ?)
           ON DUPLICATE KEY UPDATE \`value\` = VALUES(\`value\`)`,
          [JSON.stringify(nextEnabled)],
        );

        res.json({ key, enabled: nextEnabled.includes(key), enabledPlugins: nextEnabled });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
