<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use App\Services\OrderDeletionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrderDeletionTest extends TestCase
{
    use RefreshDatabase;

    public function test_cannot_delete_paid_order(): void
    {
        $this->seed();
        $user = User::where('email', 'user@cozyyarn.vn')->first();

        $order = Order::create([
            'user_id'          => $user->id,
            'customer_name'    => 'Test',
            'customer_phone'   => '0900000000',
            'shipping_address' => 'Test address',
            'subtotal'         => 100000,
            'shipping_fee'     => 0,
            'total_amount'     => 100000,
            'payment_method'   => 'bank',
            'payment_status'   => 'paid',
            'status'           => 'pending',
        ]);

        $service = app(OrderDeletionService::class);
        $data = \App\Support\OrderStore::find($order->id);

        $this->assertFalse($service->canDelete($data));

        $this->expectException(\RuntimeException::class);
        $service->deleteOne($order->id);
    }

    public function test_can_delete_pending_unpaid_order(): void
    {
        $this->seed();
        $user = User::where('email', 'user@cozyyarn.vn')->first();

        $order = Order::create([
            'user_id'          => $user->id,
            'customer_name'    => 'Test',
            'customer_phone'   => '0900000000',
            'shipping_address' => 'Test address',
            'subtotal'         => 100000,
            'shipping_fee'     => 0,
            'total_amount'     => 100000,
            'payment_method'   => 'cod',
            'payment_status'   => 'pending',
            'status'           => 'pending',
        ]);

        $service = app(OrderDeletionService::class);
        $this->assertTrue($service->deleteOne($order->id));
        $this->assertNull(Order::find($order->id));
    }
}
