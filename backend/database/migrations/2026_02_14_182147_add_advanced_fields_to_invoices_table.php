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
        Schema::table('invoices', function (Blueprint $table) {
            $table->string('invoice_number')->nullable()->after('id');
            $table->string('customer_gst_number')->nullable()->after('customer_phone');
            $table->decimal('paid_amount', 10, 2)->default(0)->after('final_amount');
            $table->decimal('due_amount', 10, 2)->default(0)->after('paid_amount');
            $table->date('due_date')->nullable()->after('due_amount');

            // Add unique constraint for invoice_number per company
            $table->unique(['company_id', 'invoice_number'], 'invoices_company_invoice_number_unique');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('invoices', function (Blueprint $table) {
            //
        });
    }
};
