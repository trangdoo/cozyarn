<?php

namespace App\Services;

use App\Models\Order;
use App\Support\AdminInbox;
use App\Support\OrderStore;
use App\Plugin\Hook;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class CheckoutService
{
    private const int FREE_SHIP_THRESHOLD = 500000;
    private const int FREE_SHIP_QTY = 10;
    private const int SHIPPING_FEE = 25000;

    public function __construct(
        private readonly CartService $cart,
        private readonly CouponService $coupons,
        private readonly InventoryService $inventory,
    ) {}

    public function beginCheckout(array $keys, int $userId): void
    {
        $this->cart->setCheckoutSelection($keys, $userId);
    }

    /** @return array<string, array<string, mixed>> */
    public function getCheckoutItems(int $userId): array
    {
        return $this->cart->checkoutItems($userId);
    }

    /** @return array{0: int, 1: int, 2: int} subtotal, shipping, total */
    public function calcTotals(array $items): array
    {
        $subtotal = 0;
        $qtySum   = 0;
        foreach ($items as $it) {
            $qty       = (int) $it['qty'];
            $subtotal += ((int) $it['price']) * $qty;
            $qtySum   += $qty;
        }
        $freeShip    = $subtotal >= self::FREE_SHIP_THRESHOLD || $qtySum >= self::FREE_SHIP_QTY;
        $shippingFee = $freeShip ? 0 : self::SHIPPING_FEE;

        return [$subtotal, $shippingFee, $subtotal + $shippingFee];
    }

    /**
     * @param array<string, mixed> $data validated checkout form
     * @return array{order: Order, orderId: string, total: int, payment: string}
     */
    public function placeOrder(int $userId, array $data, ?string $discountCode = null): array
    {
        $items = $this->getCheckoutItems($userId);
        if (empty($items)) {
            throw new RuntimeException('Chưa có sản phẩm nào được chọn để thanh toán.');
        }

        [$subtotal, $shippingFee, $total] = $this->calcTotals($items);

        $couponResult = $this->coupons->apply($discountCode, $subtotal, $shippingFee, $total);
        $total        = $couponResult['total'];
        $discount     = $couponResult['discount'];

        // Plugin khác vẫn có thể chỉnh tổng (WelcomeBanner không dùng, giữ hook mở rộng).
        $newTotal = (int) Hook::filter('checkout.total', $total, [
            'code'        => $discountCode ?? '',
            'subtotal'    => $subtotal,
            'shippingFee' => $shippingFee,
            'items'       => $items,
        ]);
        if ($newTotal !== $total) {
            $discount += max(0, $total - $newTotal);
            $total = $newTotal;
        }

        $order = DB::transaction(function () use ($userId, $data, $items, $subtotal, $shippingFee, $discount, $discountCode, $total, $couponResult) {
            $this->inventory->decrementForOrderItems($items);

            $order = OrderStore::create($userId, $data, $items, [
                'subtotal'      => $subtotal,
                'shippingFee'   => $shippingFee,
                'discount'      => $discount,
                'discount_code' => $discount > 0 ? ($couponResult['code'] ?? $discountCode) : null,
                'total'         => $total,
            ]);

            $keys = array_keys($items);
            $this->cart->removeMany($keys, $userId);
            $this->cart->clearCheckoutSelection($userId);

            if ($discount > 0 && !empty($couponResult['code'])) {
                $this->coupons->incrementUsage($couponResult['code']);
            }

            return $order;
        });

        $orderId = (string) $order->id;
        $payment = $data['payment'] ?? 'cod';

        if ($payment === 'cod') {
            AdminInbox::push([
                'type'    => 'order_new',
                'title'   => "Đơn hàng mới #DH{$orderId} (COD)",
                'content' => sprintf(
                    '%s · %s · %s ₫',
                    $data['name'],
                    $data['phone'],
                    number_format($total, 0, ',', '.'),
                ),
                'link'    => route('admin.orders.show', ['id' => $orderId]),
                'meta'    => ['order_id' => $orderId, 'payment' => 'cod', 'total' => $total],
            ]);
        }

        return [
            'order'   => $order,
            'orderId' => $orderId,
            'total'   => $total,
            'payment' => $payment,
        ];
    }
}
