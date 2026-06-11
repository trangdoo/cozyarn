<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Transaction;
use App\Support\AdminInbox;
use App\Support\OrderStore;
use App\Support\SettingsStore;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

class WebHookController
{
    public function sepay(Request $request): JsonResponse
    {
        if (! $this->verifyApiKey($request)) {
            return response()->json(['success' => false, 'message' => 'Unauthorized'], 401);
        }

        $body = (string) $request->getContent();
        if ($body === '') {
            Log::info('SePay webhook: empty body (likely connectivity test from dashboard).');
            return response()->json(['success' => true, 'message' => 'pong']);
        }

        $data = json_decode($body, true);
        if (! is_array($data)) {
            Log::warning('SePay webhook: body is not valid JSON.', ['body' => mb_substr($body, 0, 500)]);
            return response()->json(['success' => true, 'message' => 'accepted (non-json)']);
        }

        if (empty($data['id'])) {
            Log::info('SePay webhook: payload missing "id" — likely a test ping.', ['payload' => $data]);
            return response()->json(['success' => true, 'message' => 'accepted (no transaction id)']);
        }

        try {
            DB::transaction(function () use ($data, $body) {
                $existing = Transaction::where('sepay_id', $data['id'])->lockForUpdate()->first();

                if (!$existing) {
                    $tx = Transaction::create([
                        'sepay_id'         => $data['id'],
                        'gateway'          => $data['gateway'] ?? '',
                        'transaction_date' => $data['transactionDate'] ?? now(),
                        'account_number'   => $data['accountNumber'] ?? null,
                        'sub_account'      => $data['subAccount'] ?? null,
                        'code'             => $data['code'] ?? null,
                        'amount_in'        => ($data['transferType'] ?? null) === 'in'  ? (int) ($data['transferAmount'] ?? 0) : 0,
                        'amount_out'       => ($data['transferType'] ?? null) === 'out' ? (int) ($data['transferAmount'] ?? 0) : 0,
                        'accumulated'      => (int) ($data['accumulated'] ?? 0),
                        'content'          => $data['content'] ?? null,
                        'reference_code'   => $data['referenceCode'] ?? null,
                        'body'             => $body,
                    ]);
                    $this->tryMarkOrderPaid($data, $tx->id);
                } else {
                    // Retry path: transaction đã lưu nhưng đơn có thể chưa được đánh dấu paid.
                    $this->tryMarkOrderPaid($data, $existing->id);
                }
            });

            return response()->json(['success' => true]);
        } catch (Throwable $e) {
            Log::error('SePay webhook error', ['error' => $e->getMessage(), 'sepay_id' => $data['id'] ?? null]);
            return response()->json(['success' => false, 'message' => 'Internal error'], 500);
        }
    }

    private function verifyApiKey(Request $request): bool
    {
        $expected = (string) SettingsStore::paymentConfig()['api_key'];
        if ($expected === '') {
            Log::warning('SePay API key is not configured');
            return false;
        }

        $header = (string) $request->header('Authorization', '');
        if (! preg_match('/^Apikey\s+(.+)$/i', $header, $m)) {
            return false;
        }

        return hash_equals($expected, trim($m[1]));
    }

    private function tryMarkOrderPaid(array $data, int $transactionId): void
    {
        if (($data['transferType'] ?? null) !== 'in') {
            return;
        }

        $orderId = $this->extractOrderId($data);
        if ($orderId === null) {
            return;
        }

        $amount = (int) ($data['transferAmount'] ?? 0);
        $order  = Order::where('id', $orderId)->lockForUpdate()->first();

        if (!$order) {
            return;
        }

        if ($order->payment_status === 'paid') {
            return;
        }

        if (!in_array($order->payment_method, ['bank', 'momo'], true)) {
            return;
        }

        if (in_array($order->status, ['cancelled', 'returned'], true)) {
            Log::warning('SePay: payment received for cancelled/returned order', ['order_id' => $orderId]);
            return;
        }

        if ((int) $order->total_amount > $amount) {
            Log::info('SePay: underpayment', ['order_id' => $orderId, 'expected' => $order->total_amount, 'received' => $amount]);
            return;
        }

        if ($amount > (int) $order->total_amount) {
            Log::info('SePay: overpayment', ['order_id' => $orderId, 'expected' => $order->total_amount, 'received' => $amount]);
        }

        $isFirstPaid = OrderStore::markPaid($orderId);

        if ($isFirstPaid) {
            $order->update(['matched_transaction_id' => $transactionId]);

            AdminInbox::push([
                'type'    => 'order_paid',
                'title'   => "Đơn #DH{$orderId} đã thanh toán",
                'content' => sprintf(
                    'Đã nhận %s qua chuyển khoản — chờ admin xác nhận đơn.',
                    number_format($amount, 0, ',', '.') . ' ₫',
                ),
                'link'    => route('admin.orders.show', ['id' => $orderId]),
                'meta'    => [
                    'order_id' => $orderId,
                    'payment'  => 'bank',
                    'amount'   => $amount,
                    'total'    => (int) $order->total_amount,
                ],
            ]);
        }
    }

    private function extractOrderId(array $data): ?int
    {
        foreach (['code', 'content'] as $field) {
            $val = (string) ($data[$field] ?? '');
            if ($val !== '' && preg_match('/DH(\d+)/i', $val, $m)) {
                return (int) $m[1];
            }
        }

        $code = trim((string) ($data['code'] ?? ''));
        if ($code !== '' && ctype_digit($code)) {
            return (int) $code;
        }

        return null;
    }
}
