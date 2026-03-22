<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->string('unit')->default('pcs')->after('price');
            $table->decimal('quantity', 10, 3)->change();
        });

        Schema::table('invoice_items', function (Blueprint $table) {
            $table->decimal('quantity', 10, 3)->change();
            $table->decimal('returned_quantity', 10, 3)->change();
        });

        Schema::table('inventory_logs', function (Blueprint $table) {
            $table->decimal('quantity', 10, 3)->change();
        });

        Schema::table('inventories', function (Blueprint $table) {
            $table->decimal('quantity', 10, 3)->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn('unit');
            $table->integer('quantity')->change();
        });

        Schema::table('invoice_items', function (Blueprint $table) {
            $table->integer('quantity')->change();
            $table->integer('returned_quantity')->change();
        });

        Schema::table('inventory_logs', function (Blueprint $table) {
            $table->integer('quantity')->change();
        });

        Schema::table('inventories', function (Blueprint $table) {
            $table->integer('quantity')->change();
        });
    }
};
