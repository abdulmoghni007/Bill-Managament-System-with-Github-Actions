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
        Schema::table('companies', function (Blueprint $table) {
            $table->string('invoice_prefix')->default('INV')->after('logo');
            $table->integer('invoice_starting_number')->default(1)->after('invoice_prefix');
            $table->integer('last_invoice_sequence')->default(0)->after('invoice_starting_number');
            $table->text('terms_and_conditions')->nullable();
            $table->text('footer_notes')->nullable();
            $table->string('gst_number')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('companies', function (Blueprint $table) {
            //
        });
    }
};
