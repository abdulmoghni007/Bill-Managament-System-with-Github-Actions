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
        Schema::dropIfExists('units');
        Schema::create('units', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('symbol', 10)->unique();
            $table->enum('type', ['weight', 'volume', 'length', 'piece']);
            $table->decimal('conversion_factor', 10, 4)->default(1.0000)->comment('Factor relative to base unit of type');
            $table->boolean('is_base')->default(false);
            $table->timestamps();
        });

        // Seed default units
        DB::table('units')->insert([
            // Weight (Base: kg)
            ['name' => 'Kilogram', 'symbol' => 'kg', 'type' => 'weight', 'conversion_factor' => 1.0000, 'is_base' => true, 'created_at' => now(), 'updated_at' => now()],
            ['name' => 'Gram', 'symbol' => 'g', 'type' => 'weight', 'conversion_factor' => 0.0010, 'is_base' => false, 'created_at' => now(), 'updated_at' => now()],

            // Volume (Base: l)
            ['name' => 'Liter', 'symbol' => 'l', 'type' => 'volume', 'conversion_factor' => 1.0000, 'is_base' => true, 'created_at' => now(), 'updated_at' => now()],
            ['name' => 'Milliliter', 'symbol' => 'ml', 'type' => 'volume', 'conversion_factor' => 0.0010, 'is_base' => false, 'created_at' => now(), 'updated_at' => now()],

            // Length (Base: m)
            ['name' => 'Meter', 'symbol' => 'm', 'type' => 'length', 'conversion_factor' => 1.0000, 'is_base' => true, 'created_at' => now(), 'updated_at' => now()],

            // Pieces
            ['name' => 'Pieces', 'symbol' => 'pcs', 'type' => 'piece', 'conversion_factor' => 1.0000, 'is_base' => true, 'created_at' => now(), 'updated_at' => now()],
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('units');
    }
};
