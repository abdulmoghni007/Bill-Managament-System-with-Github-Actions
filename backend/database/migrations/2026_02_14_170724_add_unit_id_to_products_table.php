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
        Schema::table('products', function (Blueprint $table) {
            $table->unsignedBigInteger('unit_id')->nullable()->after('unit');
            $table->foreign('unit_id')->references('id')->on('units')->nullOnDelete();
        });

        // Migrate existing 'unit' string data to 'unit_id'
        $units = [
            'kg' => 'kg',
            'g' => 'g',
            'l' => 'l',
            'ml' => 'ml',
            'm' => 'm',
            'pcs' => 'pcs',
        ];

        foreach ($units as $old => $newSymbol) {
            $unitId = DB::table('units')->where('symbol', $newSymbol)->value('id');
            if ($unitId) {
                DB::table('products')->where('unit', $old)->update(['unit_id' => $unitId]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropForeign(['unit_id']);
            $table->dropColumn('unit_id');
        });
    }
};
