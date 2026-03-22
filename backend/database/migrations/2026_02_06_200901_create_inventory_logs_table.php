<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('inventory_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained()->onDelete('cascade');
            $table->foreignId('product_id')->constrained()->onDelete('cascade');
            $table->foreignId('user_id')->constrained(); // The actor
            $table->enum('type', ['in', 'out']); // in = added/returned, out = sold/removed
            $table->integer('quantity'); // Always positive
            $table->string('reason'); // 'sale', 'restock', 'return', 'adjustment'
            $table->string('reference_id')->nullable(); // e.g. Invoice ID
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('inventory_logs');
    }
};
