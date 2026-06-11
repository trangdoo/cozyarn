<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('categories', 'tag')) {
            Schema::table('categories', function (Blueprint $table) {
                $table->string('tag', 80)->nullable()->after('description');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('categories', 'tag')) {
            Schema::table('categories', function (Blueprint $table) {
                $table->dropColumn('tag');
            });
        }
    }
};
