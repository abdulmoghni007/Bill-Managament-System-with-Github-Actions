<?php

namespace App\Http\Controllers;

use App\Models\InventoryLog;
use App\Models\Product;
use Illuminate\Http\Request;
use App\Http\Requests\Inventory\AddStockRequest;
use Illuminate\Support\Facades\DB;

class InventoryController extends Controller
{
    // Add Stock (Restock or Return)
    public function addStock(AddStockRequest $request)
    {
        $user = $request->user();
        $data = $request->validated();

        return DB::transaction(function () use ($data, $user) {
            $product = Product::lockForUpdate()->find($data['product_id']);

            if ($product->company_id !== $user->company_id) {
                abort(403, 'Product does not belong to your company.');
            }

            // Update Product Quantity
            $product->increment('quantity', $data['quantity']);

            // Create Log
            InventoryLog::create([
                'company_id' => $user->company_id,
                'product_id' => $product->id,
                'user_id' => $user->id,
                'type' => 'in',
                'quantity' => $data['quantity'],
                'reason' => $data['reason'], // 'restock' or 'return'
                'notes' => $data['notes'] ?? null
            ]);

            return response()->json([
                'message' => 'Stock updated successfully',
                'product' => $product->fresh()
            ]);
        });
    }

    // Get History for a Product
    public function getHistory(Request $request, $productId)
    {
        $user = $request->user();
        if (!$user->company_id)
            abort(400);

        return InventoryLog::with('user')
            ->where('company_id', $user->company_id)
            ->where('product_id', $productId)
            ->latest()
            ->paginate(20);
    }
}
