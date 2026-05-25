<?php

namespace App\Plugins\DiscountCode;

use App\Plugin\Hook;
use App\Plugin\Plugin as BasePlugin;
use App\Services\CouponService;

/**
 * Plugin: Discount Code — đọc mã giảm giá từ bảng coupons (DB).
 */
class Plugin extends BasePlugin
{
    public function key(): string         { return 'discount_code'; }
    public function name(): string        { return 'Discount Code'; }
    public function description(): string { return 'Cho phép user nhập mã giảm giá ở checkout (COZY10, YARN50K).'; }
    public function version(): string     { return '2.0.0'; }
    public function author(): string      { return 'CozyYarn Team'; }

    public function boot(): void
    {
        // Chiết khấu xử lý trong CheckoutService + CouponService (DB).
        // Plugin chỉ render danh sách mã trên trang checkout.
        Hook::listen('checkout.payment_extra', function (): string {
            $service = app(CouponService::class);
            $rows = '';
            foreach ($service->listActiveForDisplay() as $row) {
                $rows .= sprintf(
                    '<li><code style="background:#fde4ee;padding:2px 8px;border-radius:6px">%s</code> — %s</li>',
                    htmlspecialchars($row['code']),
                    htmlspecialchars($row['label']),
                );
            }
            if ($rows === '') {
                return '';
            }
            return <<<HTML
                <div style="margin-top:10px;padding:12px;border:1px dashed #f5d6e3;border-radius:10px;background:#fff7fb">
                    <strong style="font-size:13px;color:#b55a82">🎟️ Mã giảm giá</strong>
                    <ul style="margin:6px 0 0 18px;font-size:13px;line-height:1.7;color:#7f4e63">{$rows}</ul>
                    <small style="display:block;margin-top:4px;color:#a07688">Nhập mã vào ô bên dưới khi thanh toán.</small>
                </div>
            HTML;
        }, priority: 10);
    }
}
