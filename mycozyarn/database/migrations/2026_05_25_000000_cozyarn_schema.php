<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Schema CozyYarn — single migration for migrate:fresh.
 * Thay thế các migration cũ (đã chuyển sang _backup/).
 */
return new class extends Migration {
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100);
            $table->string('email', 100)->unique();
            $table->string('password', 255);
            $table->string('phone', 20)->nullable();
            $table->text('address')->nullable();
            $table->string('avatar', 255)->nullable();
            $table->string('role', 20)->default('user');
            $table->string('status', 20)->default('active');
            $table->rememberToken();
            $table->timestamps();
        });

        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });

        Schema::create('cache', function (Blueprint $table) {
            $table->string('key')->primary();
            $table->mediumText('value');
            $table->integer('expiration');
        });

        Schema::create('cache_locks', function (Blueprint $table) {
            $table->string('key')->primary();
            $table->string('owner');
            $table->integer('expiration');
        });

        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100);
            $table->string('slug', 150)->unique();
            $table->text('description')->nullable();
            $table->string('tag', 80)->nullable();
            $table->string('image', 255)->nullable();
            $table->timestamps();
        });

        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->nullable()->constrained('categories')->nullOnDelete();
            $table->string('name', 255);
            $table->string('slug', 255)->unique();
            $table->text('description')->nullable();
            $table->string('short_desc', 500)->nullable();
            $table->decimal('price', 12, 2);
            $table->decimal('old_price', 12, 2)->nullable();
            $table->integer('stock_quantity')->default(0);
            $table->string('unit', 30)->default('cuộn');
            $table->string('tag', 30)->nullable();
            $table->string('thumbnail', 255)->nullable();
            $table->json('variants')->nullable();
            $table->json('sizes')->nullable();
            $table->json('features')->nullable();
            $table->string('status', 20)->default('active');
            $table->timestamps();
        });

        Schema::create('product_images', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('image_url', 255);
            $table->boolean('is_primary')->default(false);
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('app_settings', function (Blueprint $table) {
            $table->id();
            $table->string('group', 40)->default('general');
            $table->string('key', 80);
            $table->json('value')->nullable();
            $table->timestamps();
            $table->unique(['group', 'key']);
            $table->index('group');
        });

        Schema::create('coupons', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('type', 20)->default('percent');
            $table->unsignedInteger('value');
            $table->unsignedBigInteger('min_order')->default(0);
            $table->unsignedInteger('max_uses')->nullable();
            $table->unsignedInteger('used_count')->default(0);
            $table->boolean('active')->default(true);
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
        });

        Schema::create('carts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
            $table->timestamps();
        });

        Schema::create('cart_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cart_id')->constrained('carts')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('variant', 80)->nullable();
            $table->string('size', 30)->nullable();
            $table->unsignedInteger('quantity')->default(1);
            $table->decimal('unit_price', 12, 2)->nullable();
            $table->boolean('selected')->default(true);
            $table->timestamps();
            $table->unique(['cart_id', 'product_id', 'variant', 'size'], 'cart_item_unique');
        });

        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('customer_name', 120)->nullable();
            $table->string('customer_phone', 30)->nullable();
            $table->string('province', 80)->nullable();
            $table->string('district', 80)->nullable();
            $table->string('address_line', 300)->nullable();
            $table->text('shipping_address');
            $table->decimal('subtotal', 12, 2)->default(0);
            $table->decimal('shipping_fee', 12, 2)->default(0);
            $table->decimal('discount', 12, 2)->default(0);
            $table->string('discount_code', 40)->nullable();
            $table->decimal('total_amount', 12, 2);
            $table->string('payment_method', 20)->default('cod');
            $table->string('payment_status', 20)->default('pending');
            $table->string('status', 30)->default('pending');
            $table->json('status_history')->nullable();
            $table->text('note')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->unsignedBigInteger('matched_transaction_id')->nullable();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamp('shipped_at')->nullable();
            $table->timestamp('delivered_at')->nullable();
            $table->timestamp('received_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->string('cancel_reason', 500)->nullable();
            $table->timestamp('return_requested_at')->nullable();
            $table->string('return_reason', 500)->nullable();
            $table->string('return_rejection_reason', 500)->nullable();
            $table->json('return_evidence')->nullable();
            $table->timestamp('refunded_at')->nullable();
            $table->timestamps();
            $table->index(['payment_status', 'status']);
            $table->index(['user_id', 'status']);
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->unsignedBigInteger('product_id')->nullable();
            $table->string('category_slug', 80)->nullable();
            $table->string('product_slug', 120)->nullable();
            $table->string('name', 200)->nullable();
            $table->string('image', 300)->nullable();
            $table->string('variant', 80)->nullable();
            $table->string('size', 30)->nullable();
            $table->string('item_key', 255)->nullable();
            $table->unsignedInteger('quantity');
            $table->decimal('price', 12, 2);
            $table->timestamps();
            $table->index(['order_id', 'item_key']);
        });

        Schema::create('transactions', function (Blueprint $table) {
            $table->id();
            $table->string('sepay_id', 100)->nullable()->unique();
            $table->string('gateway', 50)->nullable();
            $table->timestamp('transaction_date')->nullable();
            $table->string('account_number', 50)->nullable();
            $table->string('sub_account', 50)->nullable();
            $table->string('code', 50)->nullable();
            $table->bigInteger('amount_in')->default(0);
            $table->bigInteger('amount_out')->default(0);
            $table->bigInteger('accumulated')->default(0);
            $table->text('content')->nullable();
            $table->string('reference_code', 100)->nullable();
            $table->text('body')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->foreign('matched_transaction_id')
                ->references('id')
                ->on('transactions')
                ->nullOnDelete();
        });

        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->unsignedBigInteger('product_id')->nullable();
            $table->string('item_key', 255);
            $table->string('product_category', 80)->nullable();
            $table->string('product_slug', 120)->nullable();
            $table->string('product_name', 200)->nullable();
            $table->string('product_image', 300)->nullable();
            $table->string('variant', 80)->nullable();
            $table->string('size', 30)->nullable();
            $table->unsignedTinyInteger('rating');
            $table->text('comment')->nullable();
            $table->text('admin_reply')->nullable();
            $table->timestamps();
            $table->unique(['order_id', 'item_key']);
        });

        Schema::create('messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sender_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('receiver_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('content')->nullable();
            $table->boolean('is_read')->default(false);
            $table->unsignedBigInteger('thread_id')->nullable();
            $table->string('sender_type', 10)->default('user');
            $table->string('image_url', 300)->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->nullable();
        });

        Schema::create('chat_threads', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('thread_key', 160);
            $table->string('title', 200);
            $table->string('subtitle', 300)->nullable();
            $table->string('type', 30)->default('shop');
            $table->json('product_meta')->nullable();
            $table->boolean('pinned')->default(false);
            $table->boolean('muted')->default(false);
            $table->timestamp('last_read_by_user')->nullable();
            $table->timestamp('last_read_by_shop')->nullable();
            $table->string('last_preview', 300)->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'thread_key']);
            $table->index(['user_id', 'updated_at']);
        });

        Schema::table('messages', function (Blueprint $table) {
            $table->foreign('thread_id')->references('id')->on('chat_threads')->cascadeOnDelete();
        });

        Schema::create('notifications', function (Blueprint $table) {
            $table->id();
            $table->string('notif_key', 120)->nullable();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('type', 30)->default('order');
            $table->string('title', 200);
            $table->text('content')->nullable();
            $table->string('link', 300)->nullable();
            $table->string('icon', 50)->nullable();
            $table->boolean('is_read')->default(false);
            $table->timestamp('read_at')->nullable();
            $table->json('meta')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['user_id', 'is_read']);
            $table->index(['user_id', 'created_at']);
            $table->unique(['user_id', 'notif_key']);
        });

        Schema::create('admin_notifications', function (Blueprint $table) {
            $table->id();
            $table->string('notif_key', 120)->nullable()->unique();
            $table->string('type', 30)->default('system');
            $table->string('title', 200);
            $table->text('content')->nullable();
            $table->string('link', 300)->nullable();
            $table->boolean('is_read')->default(false);
            $table->timestamp('read_at')->nullable();
            $table->json('meta')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['type', 'is_read']);
            $table->index('created_at');
        });

        Schema::create('broadcasts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sender_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('type', 30)->default('promo');
            $table->string('title', 200);
            $table->text('content')->nullable();
            $table->string('link', 300)->nullable();
            $table->string('icon', 50)->nullable();
            $table->string('recipients', 500)->default('all');
            $table->json('meta')->nullable();
            $table->timestamp('send_at')->nullable();
            $table->timestamps();
            $table->index('send_at');
        });

        Schema::create('broadcast_deliveries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('broadcast_id')->constrained('broadcasts')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->timestamp('delivered_at')->useCurrent();
            $table->unique(['broadcast_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('broadcast_deliveries');
        Schema::dropIfExists('broadcasts');
        Schema::dropIfExists('admin_notifications');
        Schema::dropIfExists('notifications');
        Schema::table('messages', function (Blueprint $table) {
            $table->dropForeign(['thread_id']);
        });
        Schema::dropIfExists('chat_threads');
        Schema::dropIfExists('messages');
        Schema::dropIfExists('reviews');
        Schema::dropIfExists('transactions');
        Schema::dropIfExists('order_items');
        Schema::table('orders', function (Blueprint $table) {
            $table->dropForeign(['matched_transaction_id']);
        });
        Schema::dropIfExists('orders');
        Schema::dropIfExists('cart_items');
        Schema::dropIfExists('carts');
        Schema::dropIfExists('app_settings');
        Schema::dropIfExists('coupons');
        Schema::dropIfExists('product_images');
        Schema::dropIfExists('products');
        Schema::dropIfExists('categories');
        Schema::dropIfExists('cache_locks');
        Schema::dropIfExists('cache');
        Schema::dropIfExists('sessions');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('users');
    }
};
