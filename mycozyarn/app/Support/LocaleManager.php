<?php

namespace App\Support;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class LocaleManager
{
    public static function detectCountry(Request $request): string
    {
        $cf = strtoupper(trim((string) $request->header('CF-IPCountry', '')));
        if ($cf !== '' && $cf !== 'XX' && strlen($cf) === 2) {
            return $cf;
        }

        $ip = (string) $request->ip();
        if ($ip === '' || in_array($ip, ['127.0.0.1', '::1'], true)) {
            return config('locales.default.country', 'VN');
        }

        try {
            $res = Http::timeout(2)->get("http://ip-api.com/json/{$ip}", ['fields' => 'countryCode']);
            if ($res->successful()) {
                $code = strtoupper((string) ($res->json('countryCode') ?? ''));
                if (strlen($code) === 2) {
                    return $code;
                }
            }
        } catch (\Throwable) {
            // fallback below
        }

        return config('locales.default.country', 'VN');
    }

    /** @return array{locale: string, currency: string, country: string} */
    public static function resolveForCountry(string $country): array
    {
        $map = config('locales.countries', []);
        $def = config('locales.default', ['locale' => 'vi', 'currency' => 'VND', 'country' => 'VN']);

        if (isset($map[$country])) {
            return [
                'locale'   => $map[$country]['locale'],
                'currency' => $map[$country]['currency'],
                'country'  => $country,
            ];
        }

        return [
            'locale'   => 'en',
            'currency' => 'USD',
            'country'  => $country,
        ];
    }

    public static function formatMoney(int $amountVnd, ?string $currency = null): string
    {
        $currency = $currency ?? session('currency', config('locales.default.currency', 'VND'));
        $rates    = SettingsStore::exchangeRates();
        $meta     = config("locales.currencies.{$currency}", ['symbol' => $currency, 'decimals' => 2, 'position' => 'after']);

        $rate      = (float) ($rates[$currency] ?? 1);
        $converted = $amountVnd * $rate;
        $decimals  = (int) ($meta['decimals'] ?? 0);
        $formatted = number_format($converted, $decimals, '.', ',');

        $symbol = (string) ($meta['symbol'] ?? $currency);
        if (($meta['position'] ?? 'after') === 'before') {
            return $symbol . $formatted;
        }
        return $formatted . ' ' . $symbol;
    }

    public static function applySession(string $locale, string $currency, string $country): void
    {
        session([
            'locale'   => $locale,
            'currency' => $currency,
            'country'  => $country,
        ]);
        app()->setLocale($locale);
    }
}
