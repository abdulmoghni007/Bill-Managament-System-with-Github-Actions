<?php

namespace App\Http\Controllers;

use App\Models\Unit;
use Illuminate\Http\Request;

class UnitController extends Controller
{
    public function index()
    {
        return Unit::all();
    }

    public function store(Request $request)
    {
        if (!$request->user()->hasRole('super_admin')) {
            abort(403, 'Unauthorized action.');
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'symbol' => 'required|string|max:10|unique:units,symbol',
            'type' => 'required|in:weight,volume,length,piece',
            'conversion_factor' => 'required|numeric|min:0.0001',
            'is_base' => 'boolean'
        ]);

        $unit = Unit::create($validated);
        return response()->json($unit, 201);
    }

    public function update(Request $request, Unit $unit)
    {
        if (!$request->user()->hasRole('super_admin')) {
            abort(403, 'Unauthorized action.');
        }

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'symbol' => 'sometimes|string|max:10|unique:units,symbol,' . $unit->id,
            'type' => 'sometimes|in:weight,volume,length,piece',
            'conversion_factor' => 'sometimes|numeric|min:0.0001',
            'is_base' => 'boolean'
        ]);

        $unit->update($validated);
        return $unit;
    }

    public function destroy(Unit $unit)
    {
        if (!auth()->user()->hasRole('super_admin')) {
            abort(403, 'Unauthorized action.');
        }

        if ($unit->products()->exists()) {
            return response()->json(['message' => 'Cannot delete unit because it is assigned to products.'], 400);
        }

        if ($unit->invoiceItems()->exists()) {
            return response()->json(['message' => 'Cannot delete unit because it appears in invoices.'], 400);
        }

        $unit->delete();
        return response()->noContent();
    }
}
