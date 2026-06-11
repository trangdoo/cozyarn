<?php

namespace App\Support;

use App\Models\AppSetting;
use Illuminate\Support\Facades\Cache;

/**
 * DB-backed CMS settings — merge với .env cho payment (production admin có thể override).
 */
class SettingsStore
{
    private const CACHE_KEY = 'app_settings_all';
    private const CACHE_TTL = 300;

    public static function get(string $group, string $key, mixed $default = null): mixed
    {
        $all = self::allGrouped();
        return $all[$group][$key] ?? $default;
    }

    public static function set(string $group, string $key, mixed $value): void
    {
        AppSetting::updateOrCreate(
            ['group' => $group, 'key' => $key],
            ['value' => is_array($value) ? $value : ['v' => $value]],
        );
        Cache::forget(self::CACHE_KEY);
    }

    /** @return array<string, array<string, mixed>> */
    public static function allGrouped(): array
    {
        return Cache::remember(self::CACHE_KEY, self::CACHE_TTL, function () {
            $result = [];
            foreach (AppSetting::all() as $row) {
                $val = $row->value;
                $result[$row->group][$row->key] = is_array($val) && array_key_exists('v', $val) && count($val) === 1
                    ? $val['v']
                    : $val;
            }
            return $result;
        });
    }

    /** SePay + bank/MoMo — DB override .env khi admin đã cấu hình. */
    public static function paymentConfig(): array
    {
        $db = self::allGrouped()['payment'] ?? [];

        return [
            'api_key' => $db['sepay_api_key'] ?? config('services.sepay.api_key'),
            'bank'    => [
                'bank'           => $db['bank_code'] ?? config('services.sepay.bank.bank'),
                'bank_name'      => $db['bank_name'] ?? config('services.sepay.bank.bank_name'),
                'account_number' => $db['bank_account'] ?? config('services.sepay.bank.account_number'),
                'account_name'   => $db['bank_account_name'] ?? config('services.sepay.bank.account_name'),
            ],
            'momo' => [
                'phone' => $db['momo_phone'] ?? config('services.sepay.momo.phone'),
                'name'  => $db['momo_name'] ?? config('services.sepay.momo.name'),
            ],
        ];
    }

    /** @return array<string, float> currency code => rate from VND */
    public static function exchangeRates(): array
    {
        $rates = self::get('locale', 'exchange_rates', null);
        if (is_array($rates) && !empty($rates)) {
            return $rates;
        }
        return config('locales.exchange_rates', ['VND' => 1]);
    }

    /** Cấu hình thương hiệu & nội dung trang — admin override, fallback giá trị mặc định. */
    public static function siteConfig(): array
    {
        $db = self::allGrouped()['site'] ?? [];

        $defaults = self::defaultSiteConfig();
        $merged   = array_replace_recursive($defaults, array_filter($db, fn ($v) => $v !== null && $v !== ''));

        if (! empty($db['carousel']) && is_array($db['carousel'])) {
            $merged['carousel'] = $db['carousel'];
        }

        return $merged;
    }

    /** @return array<string, mixed> */
    private static function defaultSiteConfig(): array
    {
        return [
            'site_name'    => 'CozyYarn',
            'tagline'      => 'Handmade · Pastel · Cozy',
            'avatar'       => '/images/avartar.jpg',
            'logo'         => '/images/avartar.jpg',
            'favicon'      => null,
            'footer_about' => null,
            'contact'      => [
                'address' => 'Mỹ Đình, Nam Từ Liêm, Hà Nội',
                'phone'   => '0123.456.789',
                'email'   => 'hello@cozyyarn.vn',
            ],
            'social' => [
                'facebook'  => 'https://www.facebook.com/ne.mituot.257',
                'instagram' => 'https://www.instagram.com/_t.298/',
                'tiktok'    => 'https://www.tiktok.com/@_doo.ttter',
                'messenger' => 'https://www.facebook.com/messages/e2ee/t/7308852142511151',
                'zalo'      => '#',
            ],
            'hours' => [
                ['key' => 'weekdays', 'time' => '8:00 – 21:00'],
                ['key' => 'saturday', 'time' => '9:00 – 21:00'],
                ['key' => 'sunday', 'time' => '9:00 – 18:00'],
            ],
            'home_tagline' => [
                'sub'  => 'Chào mừng bạn đến với CozyYarn',
                'body' => "Tiệm len handmade nhỏ xinh - nơi mỗi cuộn len\nđược chọn lọc kỹ càng để mang đến sự ấm áp\nvà cảm hứng sáng tạo cho bạn.",
            ],
            'carousel' => [
                [
                    'image'    => '/images/1.jpg',
                    'small'    => 'Welcome to',
                    'title'    => 'Handmade Yarn Products',
                    'desc'     => 'Discover beautiful handmade yarn and accessories for your every project.',
                    'btn_text' => 'SHOP NOW',
                    'btn_url'  => '/shop',
                    'tone'     => 'tone-1',
                ],
                [
                    'image'    => '/images/2.jpg',
                    'small'    => 'Cozy collection',
                    'title'    => 'Soft Pastel Fibers',
                    'desc'     => 'Pick premium yarn bundles to bring comfort and warmth to your creations.',
                    'btn_text' => 'SHOP NOW',
                    'btn_url'  => '/shop',
                    'tone'     => 'tone-2',
                ],
                [
                    'image'    => '/images/3.jpg',
                    'small'    => 'Maker essentials',
                    'title'    => 'Needles & Cute Tools',
                    'desc'     => 'Everything you need from starter kits to pro tools in one sweet place.',
                    'btn_text' => 'SHOP NOW',
                    'btn_url'  => '/shop',
                    'tone'     => 'tone-3',
                ],
                [
                    'image'    => '/images/4.jpg',
                    'small'    => 'Try new patterns',
                    'title'    => 'Creative Starter Packs',
                    'desc'     => 'Follow ready templates and create handmade gifts for friends and family.',
                    'btn_text' => 'SHOP NOW',
                    'btn_url'  => '/shop',
                    'tone'     => 'tone-4',
                ],
            ],
        ];
    }

    /** OAuth Google/Facebook — DB override .env. */
    public static function oauthConfig(): array
    {
        $db = self::allGrouped()['oauth'] ?? [];

        $googleSecret = (string) ($db['google_client_secret'] ?? config('services.google.client_secret', ''));
        $facebookSecret = (string) ($db['facebook_client_secret'] ?? config('services.facebook.client_secret', ''));

        $googleId = (string) ($db['google_client_id'] ?? config('services.google.client_id', ''));
        $facebookId = (string) ($db['facebook_client_id'] ?? config('services.facebook.client_id', ''));

        $googleEnabled = filter_var($db['google_enabled'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $facebookEnabled = filter_var($db['facebook_enabled'] ?? false, FILTER_VALIDATE_BOOLEAN);

        return [
            'google' => [
                'enabled'       => $googleEnabled && $googleId !== '' && $googleSecret !== '',
                'client_id'     => $googleId,
                'client_secret' => $googleSecret,
                'redirect'      => url('/auth/google/callback'),
            ],
            'facebook' => [
                'enabled'       => $facebookEnabled && $facebookId !== '' && $facebookSecret !== '',
                'client_id'     => $facebookId,
                'client_secret' => $facebookSecret,
                'redirect'      => url('/auth/facebook/callback'),
            ],
        ];
    }

    /** Chỉ trạng thái bật/tắt — dùng cho view (không lộ secret). */
    public static function oauthPublicConfig(): array
    {
        $cfg = self::oauthConfig();

        return [
            'google'   => ['enabled' => $cfg['google']['enabled']],
            'facebook' => ['enabled' => $cfg['facebook']['enabled']],
        ];
    }

    /** Form admin — có redirect URI, không trả secret. */
    public static function oauthAdminConfig(): array
    {
        $db  = self::allGrouped()['oauth'] ?? [];
        $cfg = self::oauthConfig();

        return [
            'google' => [
                'enabled'    => filter_var($db['google_enabled'] ?? false, FILTER_VALIDATE_BOOLEAN),
                'client_id'  => $cfg['google']['client_id'],
                'redirect'   => $cfg['google']['redirect'],
                'has_secret' => ($db['google_client_secret'] ?? '') !== '' || ! empty(config('services.google.client_secret')),
            ],
            'facebook' => [
                'enabled'    => filter_var($db['facebook_enabled'] ?? false, FILTER_VALIDATE_BOOLEAN),
                'client_id'  => $cfg['facebook']['client_id'],
                'redirect'   => $cfg['facebook']['redirect'],
                'has_secret' => ($db['facebook_client_secret'] ?? '') !== '' || ! empty(config('services.facebook.client_secret')),
            ],
        ];
    }
}
