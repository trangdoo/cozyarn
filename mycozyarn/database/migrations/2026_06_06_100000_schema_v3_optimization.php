<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Schema v3 — upgrade path for DB đã có schema cũ (idempotent, an toàn với migrate:fresh).
 */
return new class extends Migration {
    public function up(): void
    {
        if (!Schema::hasTable('app_settings')) {
            Schema::create('app_settings', function (Blueprint $table) {
                $table->id();
                $table->string('group', 40)->default('general');
                $table->string('key', 80);
                $table->json('value')->nullable();
                $table->timestamps();
                $table->unique(['group', 'key']);
                $table->index('group');
            });
        }

        Schema::table('orders', function (Blueprint $table) {
            if (!Schema::hasColumn('orders', 'return_rejection_reason')) {
                $table->string('return_rejection_reason', 500)->nullable()->after('return_reason');
            }
            if (!Schema::hasColumn('orders', 'matched_transaction_id')) {
                $table->unsignedBigInteger('matched_transaction_id')->nullable()->after('paid_at');
            }
        });

        if (! $this->indexExists('orders', 'orders_payment_status_status_index')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->index(['payment_status', 'status']);
            });
        }

        if (! $this->indexExists('orders', 'orders_user_id_status_index')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->index(['user_id', 'status']);
            });
        }

        if (!Schema::hasColumn('cart_items', 'unit_price')) {
            Schema::table('cart_items', function (Blueprint $table) {
                $table->decimal('unit_price', 12, 2)->nullable()->after('quantity');
            });
        }

        if (Schema::hasTable('transactions') && Schema::hasColumn('orders', 'matched_transaction_id')) {
            $fkName = 'orders_matched_transaction_id_foreign';
            if (! $this->foreignKeyExists('orders', $fkName)) {
                Schema::table('orders', function (Blueprint $table) {
                    $table->foreign('matched_transaction_id')
                        ->references('id')
                        ->on('transactions')
                        ->nullOnDelete();
                });
            }
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('orders', 'matched_transaction_id')) {
            Schema::table('orders', function (Blueprint $table) {
                try {
                    $table->dropForeign(['matched_transaction_id']);
                } catch (\Throwable) {
                    // FK may not exist on partial installs
                }
            });
        }

        Schema::table('orders', function (Blueprint $table) {
            $drops = [];
            if (Schema::hasColumn('orders', 'return_rejection_reason')) {
                $drops[] = 'return_rejection_reason';
            }
            if (Schema::hasColumn('orders', 'matched_transaction_id')) {
                $drops[] = 'matched_transaction_id';
            }
            if ($drops !== []) {
                $table->dropColumn($drops);
            }
        });

        if (Schema::hasColumn('cart_items', 'unit_price')) {
            Schema::table('cart_items', function (Blueprint $table) {
                $table->dropColumn('unit_price');
            });
        }

        Schema::dropIfExists('app_settings');
    }

    private function indexExists(string $table, string $indexName): bool
    {
        $rows = Schema::getConnection()
            ->select("SHOW INDEX FROM `{$table}` WHERE Key_name = ?", [$indexName]);

        return count($rows) > 0;
    }

    private function foreignKeyExists(string $table, string $fkName): bool
    {
        $db = Schema::getConnection()->getDatabaseName();
        $rows = Schema::getConnection()->select(
            'SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS
             WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND CONSTRAINT_NAME = ? AND CONSTRAINT_TYPE = ?',
            [$db, $table, $fkName, 'FOREIGN KEY'],
        );

        return count($rows) > 0;
    }
};
