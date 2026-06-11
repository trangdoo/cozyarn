<?php

namespace App\Support;

use Carbon\Carbon;

/**
 * Timeline đơn hàng — dựa trên status + timestamp thật trong DB (admin cập nhật thủ công).
 */
class OrderTimeline
{
    public const STEPS = [
        ['key' => 'pending',   'label' => 'Chờ xác nhận',    'field' => 'created_at'],
        ['key' => 'confirmed', 'label' => 'Chờ lấy hàng',     'field' => 'confirmed_at'],
        ['key' => 'shipping',  'label' => 'Đang giao hàng',   'field' => 'shipped_at'],
        ['key' => 'delivered', 'label' => 'Đã giao hàng',     'field' => 'delivered_at'],
        ['key' => 'received',  'label' => 'Hoàn tất',         'field' => 'received_at'],
    ];

    private const FLOW = ['pending', 'confirmed', 'shipping', 'delivered', 'received'];

    public static function compute(array $order): array
    {
        $createdAt = Carbon::parse($order['created_at'] ?? now());
        $elapsed   = (int) $createdAt->diffInMinutes(now());
        $stage     = OrderStatus::stageOf($order);

        if ($stage === 'cancelled') {
            return [
                'current'   => 0,
                'elapsed'   => $elapsed,
                'cancelled' => true,
                'steps'     => [],
            ];
        }

        if (\in_array($stage, ['return_requested', 'returned'], true)) {
            return [
                'current'   => 0,
                'elapsed'   => $elapsed,
                'cancelled' => false,
                'return'    => true,
                'steps'     => [],
            ];
        }

        $currentIdx = array_search($stage, self::FLOW, true);
        if ($currentIdx === false) {
            $currentIdx = 0;
        }

        $steps = [];
        foreach (self::STEPS as $i => $step) {
            $rawAt = $order[$step['field']] ?? null;
            $at = $rawAt ? Carbon::parse($rawAt) : null;
            $steps[] = [
                ...$step,
                'is_done'    => $i < $currentIdx,
                'is_current' => $i === $currentIdx,
                'at'         => $at,
                'at_short'   => $at?->format('H:i · d/m') ?? '—',
                'at_full'    => $at?->format('H:i · d/m/Y') ?? '—',
                'is_future'  => $i > $currentIdx,
            ];
        }

        return [
            'current'   => $currentIdx,
            'elapsed'   => $elapsed,
            'cancelled' => false,
            'steps'     => $steps,
        ];
    }

    public static function currentLabel(array $order): string
    {
        return OrderStatus::label(OrderStatus::stageOf($order));
    }

    public static function currentKey(array $order): string
    {
        return OrderStatus::stageOf($order);
    }
}
