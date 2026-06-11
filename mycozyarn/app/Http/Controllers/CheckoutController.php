<?php

namespace App\Http\Controllers;

use App\Http\Requests\Order\BuyNowRequest;
use App\Http\Requests\Order\CreateOrderRequest;
use App\Http\Requests\Order\StartCheckoutRequest;
use App\Services\CartService;
use App\Services\CheckoutService;
use App\Support\Cart;
use App\Support\OrderStore;
use App\Support\SettingsStore;
use Illuminate\Http\JsonResponse;
use RuntimeException;

class CheckoutController
{
    private const string PAYMENT_MEMO_PREFIX = 'DH';

    public function __construct(
        private readonly CheckoutService $checkout,
        private readonly CartService $cart,
    ) {}

    public function start(StartCheckoutRequest $request)
    {
        $data    = $request->validated();
        $userId  = (int) auth()->id();
        $items   = Cart::items();
        $keys    = array_values(array_filter($data['keys'], fn ($k) => isset($items[$k])));

        if (empty($keys)) {
            return back()->withErrors(['keys' => 'Không có sản phẩm hợp lệ nào được chọn.']);
        }

        $this->checkout->beginCheckout($keys, $userId);
        return redirect()->route('checkout.index');
    }

    public function index()
    {
        $userId   = (int) auth()->id();
        $selected = $this->checkout->getCheckoutItems($userId);

        if (empty($selected)) {
            return redirect()->route('cart.index')
                ->withErrors(['checkout' => 'Chưa có sản phẩm nào được chọn để thanh toán.']);
        }

        [$subtotal, $shippingFee, $total] = $this->checkout->calcTotals($selected);

        return view('user.checkout.index', [
            'items'       => $selected,
            'subtotal'    => $subtotal,
            'shippingFee' => $shippingFee,
            'total'       => $total,
            'user'        => auth()->user(),
        ]);
    }

    public function preview(\Illuminate\Http\Request $request): JsonResponse
    {
        $code = trim((string) ($request->input('discount_code') ?? $request->json('discount_code', '')));

        try {
            $result = $this->checkout->previewTotals((int) auth()->id(), $code);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'message' => $e->getMessage()], 422);
        }

        return response()->json([
            'ok'          => true,
            'subtotal'    => $result['subtotal'],
            'shippingFee' => $result['shippingFee'],
            'discount'    => $result['discount'],
            'total'       => $result['total'],
            'code'        => $result['code'],
            'subtotal_fmt' => money($result['subtotal']),
            'shipping_fmt' => money($result['shippingFee']),
            'discount_fmt' => money($result['discount']),
            'total_fmt'    => money($result['total']),
        ]);
    }

    public function place(CreateOrderRequest $request)
    {
        $data = $request->validated();
        $code = trim((string) $request->input('discount_code', ''));

        try {
            $result = $this->checkout->placeOrder((int) auth()->id(), $data, $code);
        } catch (RuntimeException $e) {
            return redirect()->route('cart.index')->withErrors(['checkout' => $e->getMessage()]);
        }

        $orderId = $result['orderId'];
        $payment = $result['payment'];

        if (in_array($payment, ['bank', 'momo'], true)) {
            return redirect()->route('checkout.pay', ['id' => $orderId]);
        }
        return redirect()->route('checkout.success', ['id' => $orderId]);
    }

    public function pay(string $id)
    {
        $order = OrderStore::findForUser($id, (int) auth()->id());
        abort_unless($order, 404);

        $payment = $order['payment'] ?? '';
        $isOnline = in_array($payment, ['bank', 'momo'], true);

        if (!$isOnline || ($order['payment_status'] ?? 'pending') === 'paid') {
            return redirect()->route('checkout.success', ['id' => $id]);
        }

        $payload = $payment === 'momo'
            ? $this->buildMomoPayload($order)
            : $this->buildBankPayload($order);

        if (!$payload) {
            return redirect()->route('checkout.success', ['id' => $id]);
        }

        return view('user.checkout.pay', [
            'order'     => $order,
            'bank'      => $payload,
            'payMethod' => $payment,
        ]);
    }

    public function payStatus(string $id): JsonResponse
    {
        $order = OrderStore::findForUser($id, (int) auth()->id());
        if (!$order) {
            return response()->json(['ok' => false], 404);
        }
        $status = $order['payment_status'] ?? 'pending';
        return response()->json([
            'ok'             => true,
            'payment_status' => $status,
            'redirect'       => $status === 'paid' ? route('checkout.success', ['id' => $id]) : null,
        ]);
    }

    public function buyNow(BuyNowRequest $request)
    {
        $data = $request->validated();
        $qty  = (int) ($data['qty'] ?? 1);

        try {
            Cart::add('', [
                'product_id' => (int) $data['product_id'],
                'variant'    => $data['variant'] ?? null,
                'size'       => $data['size'] ?? null,
            ], $qty);
        } catch (RuntimeException $e) {
            return back()->withErrors(['cart' => $e->getMessage()]);
        }

        $product = \App\Models\Product::with('category')->findOrFail($data['product_id']);
        $key = Cart::makeKey(
            $product->category?->slug ?? '',
            $product->slug,
            $data['variant'] ?? null,
            $data['size'] ?? null,
        );

        $this->checkout->beginCheckout([$key], (int) auth()->id());
        return redirect()->route('checkout.index');
    }

    public function success(string $id)
    {
        $order = OrderStore::findForUser($id, (int) auth()->id());
        abort_unless($order, 404);

        if (in_array($order['payment'] ?? '', ['bank', 'momo'], true)
            && ($order['payment_status'] ?? 'pending') !== 'paid') {
            return redirect()->route('checkout.pay', ['id' => $id]);
        }

        return view('user.checkout.success', ['order' => $order]);
    }

    private function buildBankPayload(array $order): ?array
    {
        $cfg = SettingsStore::paymentConfig()['bank'] ?? [];
        if (empty($cfg['account_number']) || empty($cfg['bank'])) {
            return null;
        }
        $amount = (int) ($order['total'] ?? 0);
        $memo   = self::PAYMENT_MEMO_PREFIX . (string) ($order['id'] ?? '');
        $qrUrl  = sprintf(
            'https://qr.sepay.vn/img?bank=%s&acc=%s&amount=%d&des=%s&template=compact',
            urlencode($cfg['bank']),
            urlencode($cfg['account_number']),
            $amount,
            urlencode($memo),
        );
        return [
            'bank'           => $cfg['bank'],
            'bank_name'      => $cfg['bank_name'] ?? $cfg['bank'],
            'account_number' => $cfg['account_number'],
            'account_name'   => $cfg['account_name'] ?? '',
            'amount'         => $amount,
            'memo'           => $memo,
            'qr_url'         => $qrUrl,
            'method'         => 'bank',
        ];
    }

    private function buildMomoPayload(array $order): ?array
    {
        $cfg = SettingsStore::paymentConfig()['momo'] ?? [];
        if (empty($cfg['phone'])) {
            return null;
        }
        $amount = (int) ($order['total'] ?? 0);
        $memo   = self::PAYMENT_MEMO_PREFIX . (string) ($order['id'] ?? '');
        $phone  = preg_replace('/\D/', '', (string) $cfg['phone']);
        $qrUrl  = sprintf(
            'https://qr.sepay.vn/img?bank=MoMo&acc=%s&amount=%d&des=%s&template=compact',
            urlencode($phone),
            $amount,
            urlencode($memo),
        );
        return [
            'bank'           => 'MoMo',
            'bank_name'      => 'Ví MoMo',
            'account_number' => $phone,
            'account_name'   => $cfg['name'] ?? 'CozyYarn',
            'amount'         => $amount,
            'memo'           => $memo,
            'qr_url'         => $qrUrl,
            'method'         => 'momo',
        ];
    }
}
