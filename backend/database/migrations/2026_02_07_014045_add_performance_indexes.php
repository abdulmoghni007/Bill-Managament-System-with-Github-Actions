<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // Inventory Logs - Heavy filtering expected
        Schema::table('inventory_logs', function (Blueprint $table) {
            $table->index(['company_id', 'product_id']); // History of a product
            $table->index(['company_id', 'created_at']); // Recent activity
            $table->index('user_id'); // Audit by user
        });

        // Invoices - Reporting and filtering
        Schema::table('invoices', function (Blueprint $table) {
            $table->index(['company_id', 'created_at']); // Sales reports
            $table->index(['company_id', 'customer_phone']); // Customer history lookups
            $table->index('status'); // Filter paid/unpaid
        });

        // Products - Search
        Schema::table('products', function (Blueprint $table) {
            $table->index(['company_id', 'name']); // Fast search
        });
    }

    public function down(): void
    {
        Schema::table('inventory_logs', function (Blueprint $table) {
            $table->dropIndex(['company_id', 'product_id']);
            $table->dropIndex(['company_id', 'created_at']);
            $table->dropIndex(['user_id']);
        });

        Schema::table('invoices', function (Blueprint $table) {
            $table->dropIndex(['company_id', 'created_at']);
            $table->dropIndex(['company_id', 'customer_phone']);
            $table->dropIndex('status');
        });

        Schema::table('products', function (Blueprint $table) {
            $table->dropIndex(['company_id', 'name']);
        });
    }
};
