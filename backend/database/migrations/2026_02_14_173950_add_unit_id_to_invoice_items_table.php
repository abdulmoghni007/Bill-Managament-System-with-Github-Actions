<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('invoice_items', function (Blueprint $table) {
            $table->unsignedBigInteger('unit_id')->nullable()->after('quantity');
            $table->foreign('unit_id')->references('id')->on('units')->nullOnDelete();
        });

        // Backfill unit_id from products table using SQLite-compatible syntax
        DB::statement("UPDATE invoice_items SET unit_id = (SELECT unit_id FROM products WHERE products.id = invoice_items.product_id) WHERE unit_id IS NULL");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('invoice_items', function (Blueprint $table) {
            $table->dropForeign(['unit_id']);
            $table->dropColumn('unit_id');
        });
    }
};
