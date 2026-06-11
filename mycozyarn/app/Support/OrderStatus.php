<?php

namespace App\Support;

/**
 * Trạng thái đơn hàng — đọc từ DB, admin xác nhận thủ công từng bước.
 *
 * Doanh số chính thức chỉ tính khi admin hoàn tất đơn (status = received).
 * Đơn chưa hoàn tất nằm trong "đang xử lý" và có doanh thu chờ riêng.
 */
class OrderStatus
{
    public const COMPLETED = 'received';

    /** Trạng thái đang xử lý (chưa ghi doanh số). */
    public const IN_PROGRESS = [
        'pending', 'placed', 'confirmed', 'shipping', 'delivered', 'return_requested',
    ];

    /** Trạng thái kết thúc — không tính doanh thu chờ. */
    public const TERMINAL = ['cancelled', 'returned', self::COMPLETED];

    /** Stage hiện tại — luôn từ field status trong DB. */
    public static function stageOf(array $order): string
    {
        $raw = (string) ($order['status'] ?? 'pending');
        return $raw === 'placed' ? 'pending' : $raw;
    }

    public static function isCompleted(array $order): bool
    {
        return self::stageOf($order) === self::COMPLETED;
    }

    /** Đơn còn trong quy trình xử lý (chưa hoàn tất, chưa huỷ/trả). */
    public static function isInProgress(array $order): bool
    {
        return \in_array(self::stageOf($order), self::IN_PROGRESS, true);
    }

    /** Chỉ đơn hoàn tất mới ghi vào doanh số chính thức. */
    public static function countsForSales(array $order): bool
    {
        return self::isCompleted($order);
    }

    /** Ngày ghi nhận doanh số — lúc admin/khách hoàn tất đơn. */
    public static function salesDate(array $order): ?string
    {
        if (!self::countsForSales($order)) {
            return null;
        }
        return $order['received_at'] ?? $order['created_at'] ?? null;
    }

    public static function label(string $stage): string
    {
        return match ($stage) {
            'pending'          => 'Chờ xác nhận',
            'placed'           => 'Mới đặt',
            'confirmed'        => 'Chờ lấy hàng',
            'shipping'         => 'Đang giao',
            'delivered'        => 'Đã giao — chờ hoàn tất',
            self::COMPLETED    => 'Hoàn tất',
            'cancelled'        => 'Đã huỷ',
            'return_requested' => 'Yêu cầu trả hàng',
            'returned'         => 'Đã hoàn tiền',
            default            => 'Đang xử lý',
        };
    }
}
