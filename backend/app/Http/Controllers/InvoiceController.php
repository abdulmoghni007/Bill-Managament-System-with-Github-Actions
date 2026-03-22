<?php

namespace App\Http\Controllers;

use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\Product;
use Illuminate\Http\Request;
use App\Http\Requests\Invoice\StoreInvoiceRequest;
use Illuminate\Support\Facades\DB;

class InvoiceController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $companyId = $user->company_id;

        // Fallback for Super Admin
        if (!$companyId && ($user->hasRole('super_admin') || $user->roles()->where('name', 'super_admin')->exists())) {
            $headerId = $request->header('X-Company-ID');
            $companyId = ($headerId && $headerId !== 'null') ? (int) $headerId : \App\Models\Company::first()?->id;
        }

        if ($companyId) {
            $query = Invoice::with(['items.product', 'items.unit', 'user'])
                ->where('company_id', $companyId);

            if ($request->has('status')) {
                $query->where('status', $request->status);
            }

            // Allow filtering by due_amount > 0 for "Due List"
            if ($request->has('due_gt_zero')) {
                $query->where('due_amount', '>', 0);
            }

            // Search Filters
            if ($request->filled('invoice_number')) {
                $query->where('invoice_number', 'like', '%' . $request->invoice_number . '%');
            }
            if ($request->filled('customer_name')) {
                $query->where('customer_name', 'like', '%' . $request->customer_name . '%');
            }
            if ($request->filled('payment_method')) {
                $query->where('payment_method', 'like', '%' . $request->payment_method . '%');
            }
            if ($request->filled('start_date')) {
                $query->whereDate('created_at', '>=', $request->start_date);
            }
            if ($request->filled('end_date')) {
                $query->whereDate('created_at', '<=', $request->end_date);
            }
            if ($request->filled('min_amount')) {
                $query->where('final_amount', '>=', $request->min_amount);
            }
            if ($request->filled('max_amount')) {
                $query->where('final_amount', '<=', $request->max_amount);
            }

            $perPage = $request->input('per_page', 15);
            if ($perPage == -1) {
                return $query->latest()->get(); // Return Collection (Front-end handles pagination)
            }
            return $query->latest()->paginate($perPage);
        }
        return response()->json(['data' => []]);
    }

    public function store(StoreInvoiceRequest $request)
    {
        $user = $request->user();
        if (!$user->company_id) {
            abort(400, 'Company context is required.');
        }

        $data = $request->validated();

        return DB::transaction(function () use ($data, $user) {
            // 1. Calculate Totals & Validate Stock (First Pass)
            $totalAmount = 0;
            $itemsToProcess = [];

            // Pre-fetch all units to avoid N+1 inside loop
            $allUnits = \App\Models\Unit::all()->keyBy('id');

            foreach ($data['items'] as $itemData) {
                // Lock product for update to prevent race conditions
                $product = Product::lockForUpdate()->find($itemData['product_id']);

                if ($product->company_id !== $user->company_id) {
                    abort(403, "Product {$product->name} does not belong to your company.");
                }

                // Unit Conversion Logic
                $saleUnitId = $itemData['unit_id'];
                $productUnitId = $product->unit_id;

                $saleUnit = $allUnits->get($saleUnitId);
                $productUnit = $allUnits->get($productUnitId);

                if (!$saleUnit) {
                    abort(400, "Invalid unit selected for {$product->name}.");
                }

                // If product has no unit assigned (legacy), assume base unit or fail?
                // For robustness, if product has no unit, we assume it matches sale unit OR fail.
                // Let's assume strict mode: Product MUST have a unit now (migration ran).
                if (!$productUnit) {
                    // Fallback for legacy data: Assume Product is in Sale Unit (1:1)
                    // OR Abort. Let's abort to force data integrity.
                    // But migration set unit_id from string. So it should exist.
                    abort(400, "Product {$product->name} has no base unit assigned. Please update product.");
                }

                // Validate compatibility
                if ($saleUnit->type !== $productUnit->type) {
                    abort(400, "Incompatible units for {$product->name}. Cannot convert {$saleUnit->name} to {$productUnit->name}.");
                }

                // Calculate Effective Quantity to Deduct from Product Stock
                // Formula: DeductQty = SaleQty * (SaleFactor / ProductFactor)
                // Example: Sell 500g (0.001). Product is Kg (1.0).
                // Deduct = 500 * (0.001 / 1.0) = 0.5 Kg.
                $conversionRatio = $saleUnit->conversion_factor / $productUnit->conversion_factor;
                $effectiveQuantityDeducted = $itemData['quantity'] * $conversionRatio;

                if ($product->quantity < $effectiveQuantityDeducted) {
                    abort(400, "Insufficient stock for {$product->name}. Requested: {$effectiveQuantityDeducted} {$productUnit->symbol} (converted), Available: {$product->quantity} {$productUnit->symbol}");
                }

                // Calculate Price
                // The Product Price is per Base Unit (of the Product).
                // Example: Sugar $50 / Kg.
                // Selling 500g (0.5 Kg).
                // Price = 50 * 0.5 = 25.
                $lineTotal = $product->price * $effectiveQuantityDeducted;
                $totalAmount += $lineTotal;

                $itemsToProcess[] = [
                    'product' => $product,
                    'quantity' => $itemData['quantity'], // The quantity sold (e.g., 500)
                    'unit_id' => $saleUnitId,          // The unit sold (e.g., g)
                    'effective_deduction' => $effectiveQuantityDeducted, // The amount removed from stock (e.g., 0.5)
                    'price' => $product->price,        // Base price
                    'final_price' => $lineTotal        // Adjusted Price
                ];
            }

            // 2. Create Invoice
            $discount = $data['discount'] ?? 0;
            $tax = $data['tax'] ?? 0;
            $finalAmount = $totalAmount - $discount + $tax;

            // Handle Payment & Due
            $paidAmount = $data['paid_amount'] ?? $finalAmount; // Default to full payment if not specified
            // If payment_method is 'credit' (Udhaar), paid_amount might be 0.
            // But frontend should send explicit paid_amount.

            // Allow overpayment? typically no, but let's cap it or allow tip? 
            // For now, simple logic:
            $dueAmount = $finalAmount - $paidAmount;
            if ($dueAmount < 0)
                $dueAmount = 0; // No negative due (overpayment is change)

            // Determine Status
            $status = 'paid';
            if ($dueAmount > 0) {
                $status = ($paidAmount > 0) ? 'partial' : 'unpaid';
            }

            // Generate Invoice Number
            // Lock Company to ensure sequence atomicity
            $company = \App\Models\Company::lockForUpdate()->find($user->company_id);
            $nextSequence = $company->last_invoice_sequence + 1;
            // If first time, maybe check starting number? 
            // If last_invoice_sequence is 0, we can use invoice_starting_number.
            // But if we want continuous increment from a start:
            // Invoice Num = Prefix + (Start + Sequence) ?? NB: This changes previous invoice numbers if start changes!
            // BETTER: Sequence IS the number. We just initialize it to Start-1 if it's 0.
            if ($company->last_invoice_sequence == 0) {
                $nextSequence = $company->invoice_starting_number;
            } else {
                // But if user changes starting number later to higher? 
                // It's safer to just increment strict sequence. 
                // User setting 'invoice_starting_number' receives effect only if current sequence is lower?
                if ($nextSequence < $company->invoice_starting_number) {
                    $nextSequence = $company->invoice_starting_number;
                }
            }

            $formattedInvoiceNumber = ($company->invoice_prefix ?? 'INV') . '-' . str_pad($nextSequence, 4, '0', STR_PAD_LEFT);

            // Update Company Sequence
            $company->last_invoice_sequence = $nextSequence;
            $company->save();

            $invoice = Invoice::create([
                'company_id' => $user->company_id,
                'user_id' => $user->id,
                'customer_name' => $data['customer_name'] ?? 'Walk-in Customer',
                'customer_phone' => $data['customer_phone'],
                'customer_gst_number' => $data['customer_gst_number'] ?? null,
                'invoice_number' => $formattedInvoiceNumber,
                'total_amount' => $totalAmount,
                'discount' => $discount,
                'tax' => $tax,
                'final_amount' => $finalAmount,
                'paid_amount' => $paidAmount,
                'due_amount' => $dueAmount,
                'due_date' => $dueAmount > 0 ? now()->addDays(30) : null, // Default 30 days credit
                'payment_method' => $data['payment_method'] ?? 'cash',
                'status' => $status
            ]);

            // Create Initial Payment Record if paid amount > 0
            if ($paidAmount > 0) {
                \App\Models\InvoicePayment::create([
                    'invoice_id' => $invoice->id,
                    'amount' => $paidAmount,
                    'payment_method' => $data['payment_method'] ?? 'cash',
                    'notes' => 'Initial Payment',
                    'payment_date' => now()
                ]);
            }

            // 3. Create Items, Deduct Stock, Create Logs
            foreach ($itemsToProcess as $item) {
                // Create Item
                $invoice->items()->create([
                    'product_id' => $item['product']->id,
                    'quantity' => $item['quantity'],
                    'unit_id' => $item['unit_id'],
                    'returned_quantity' => 0,
                    'price' => $item['product']->price,
                    'total' => $item['final_price']
                ]);

                // Deduct Stock
                $item['product']->decrement('quantity', $item['effective_deduction']);

                // Create Audit Log
                \App\Models\InventoryLog::create([
                    'company_id' => $user->company_id,
                    'product_id' => $item['product']->id,
                    'user_id' => $user->id,
                    'type' => 'out',
                    'quantity' => $item['effective_deduction'],
                    'reason' => 'sale',
                    'reference_id' => $invoice->id,
                    'notes' => 'Invoice #' . $invoice->invoice_number
                ]);
            }

            return $invoice->load('items.product', 'items.unit');
        });
    }

    public function show(Request $request, Invoice $invoice)
    {
        $user = $request->user();
        if ($invoice->company_id !== $user->company_id) {
            abort(403);
        }
        return $invoice->load(['company', 'items.product', 'items.unit', 'user', 'payments']);
    }

    public function cancel(Request $request, $id)
    {
        $user = $request->user();

        if (!$user->hasRole(['super_admin', 'shop_manager'])) {
            abort(403, 'Only Managers can cancel invoices.');
        }

        $invoice = Invoice::where('company_id', $user->company_id)->with('items.product', 'items.unit')->findOrFail($id);

        if ($invoice->status === 'cancelled') {
            return response()->json(['message' => 'Invoice is already cancelled.'], 400);
        }

        return DB::transaction(function () use ($invoice, $user) {
            $allUnits = \App\Models\Unit::all()->keyBy('id');

            // 1. Revert Stock
            foreach ($invoice->items as $item) {
                $product = $item->product;

                // Calculate Effective Quantity to Add Back
                $quantityToAdd = $item->quantity;

                // Logic mirrors store()
                if ($item->unit_id && $product->unit_id && $item->unit_id !== $product->unit_id) {
                    $saleUnit = $allUnits->get($item->unit_id);
                    $productUnit = $allUnits->get($product->unit_id);

                    if ($saleUnit && $productUnit) {
                        $ratio = $saleUnit->conversion_factor / $productUnit->conversion_factor;
                        $quantityToAdd = $item->quantity * $ratio;
                    }
                }

                // Add stock back
                $product->increment('quantity', $quantityToAdd);

                // Log the return
                \App\Models\InventoryLog::create([
                    'company_id' => $user->company_id,
                    'product_id' => $product->id,
                    'user_id' => $user->id,
                    'type' => 'in',
                    'quantity' => $quantityToAdd, // Log converted qty
                    'reason' => 'invoice_cancelled',
                    'reference_id' => $invoice->id,
                    'notes' => 'Cancelled Invoice #' . $invoice->id
                ]);
            }

            // 2. Update Invoice Status
            $invoice->update(['status' => 'cancelled']);

            return $invoice;
        });
    }

    public function returnItem(Request $request, $id, $itemId)
    {
        $user = $request->user();
        $invoice = Invoice::where('company_id', $user->company_id)->findOrFail($id);
        $item = $invoice->items()->findOrFail($itemId); // Should load relations? will load product below

        $validated = $request->validate([
            'quantity' => 'required|numeric|min:0.001', // Allow fractional return if unit allows
            'refund_amount' => 'required|numeric|min:0',
            'reason' => 'nullable|string'
        ]);

        $returnQty = $validated['quantity']; // In Sale Unit (e.g. Grams)
        $manualRefundAmount = $validated['refund_amount'];

        $remainingQty = $item->quantity - $item->returned_quantity;

        // Use epsilon for float comparison
        if ($returnQty > $remainingQty + 0.0001) {
            return response()->json([
                'message' => "Cannot return more than sold/remaining quantity. Sold: {$item->quantity}, Returned: {$item->returned_quantity}, Remaining: {$remainingQty}"
            ], 400);
        }

        return DB::transaction(function () use ($invoice, $item, $returnQty, $manualRefundAmount, $user, $validated) {
            $allUnits = \App\Models\Unit::all()->keyBy('id');

            // 1. Update Invoice Item
            $item->increment('returned_quantity', $returnQty);

            // 2. Restock Product
            $product = $item->product;

            // Calculate Effective Return Qty
            $qtyToAdd = $returnQty;

            if ($item->unit_id && $product->unit_id && $item->unit_id !== $product->unit_id) {
                $saleUnit = $allUnits->get($item->unit_id);
                $productUnit = $allUnits->get($product->unit_id);

                if ($saleUnit && $productUnit) {
                    $ratio = $saleUnit->conversion_factor / $productUnit->conversion_factor;
                    $qtyToAdd = $returnQty * $ratio;
                }
            }

            $product->increment('quantity', $qtyToAdd);

            // 3. Log Inventory Return
            \App\Models\InventoryLog::create([
                'company_id' => $user->company_id,
                'product_id' => $product->id,
                'user_id' => $user->id,
                'type' => 'in',
                'quantity' => $qtyToAdd, // Log converted qty
                'reason' => 'return',
                'reference_id' => $invoice->id,
                'notes' => $validated['reason'] ?? 'Customer Return'
            ]);

            // 4. Recalculate Invoice Totals using Manual Refund Amount
            if ($invoice->total_amount > 0) {
                // Determine the "Goods Value" that is being returned (for Subtotal adjustment)
                // This keeps subtotal reflecting the "list price" of items
                $goodsValueReturned = $item->price * $returnQty;

                // Determine effective refund ratio for tax/discount adjustment
                // Use the manual refund amount to determine impact on Final Total
                // Logic: 
                // NewFinal = OldFinal - ManualRefund
                // We need to adjust Subtotal, Discount, Tax to make equation hold: Final = Subtotal - Discount + Tax

                // Strategy:
                // 1. Reduce Subtotal by Goods Value (keep history correct)
                // 2. Reduce Discount/Tax proportionally based on the Goods Value ratio OR Manual Refund ratio?
                // Let's stick to proportional reduction based on GOODS VALUE to keep tax compliance simple.
                // Any discrepancy between (Calculated Refund) and (Manual Refund) is effectively a change in "Discount" or "Adjustment".

                // User wants "Invoice Billing Corrected".
                // If I just subtract ManualRefund from FinalAmount, the equation might break if I don't adjust others.

                // SIMPLEST APPROACH matching User Request:
                // 1. Deduct Goods Value from Total Amount (Subtotal)
                // 2. Deduct Manual Refund from Final Amount
                // 3. Adjust Tax/Discount to balance.

                // Let's recalculate Tax based on new Subtotal (assuming fixed tax rate? No, we only have amounts).
                // Let's assume proportional reduction for Tax.
                $ratio = $goodsValueReturned / ($invoice->total_amount ?: 1); // Avoid div by zero
                $reduceTax = $invoice->tax * $ratio;

                $newTotal = $invoice->total_amount - $goodsValueReturned;
                $newTax = $invoice->tax - $reduceTax;

                // Now, solving for Discount:
                // NewFinal = NewTotal - NewDiscount + NewTax
                // NewDiscount = NewTotal + NewTax - NewFinal

                $newFinal = $invoice->final_amount - $manualRefundAmount;

                // Calculate implicit discount required to reach this Final Amount
                $newDiscount = $newTotal + $newTax - $newFinal;

                // Update Invoice
                $invoice->total_amount = max(0, $newTotal);
                $invoice->tax = max(0, $newTax);
                $invoice->final_amount = max(0, $newFinal);
                $invoice->discount = max(0, $newDiscount); // Discount absorbs the difference

                $invoice->save();
            }

            return response()->json([
                'message' => 'Item returned successfully',
                'item' => $item->fresh(),
                'product' => $product->fresh(),
                'invoice' => $invoice->fresh()
            ]);
        });
    }
    public function addPayment(Request $request, $id)
    {
        $user = $request->user();
        $invoice = Invoice::where('company_id', $user->company_id)->findOrFail($id);

        $validated = $request->validate([
            'amount' => 'required|numeric|min:0.01',
            'payment_method' => 'required|string',
            'notes' => 'nullable|string'
        ]);

        $amount = $validated['amount'];

        if ($amount > $invoice->due_amount + 0.01) { // Allow small float margin
            return response()->json(['message' => 'Payment amount exceeds due amount.'], 400);
        }

        DB::transaction(function () use ($invoice, $amount, $validated) {
            $invoice->paid_amount += $amount;
            $invoice->due_amount -= $amount;

            if ($invoice->due_amount <= 0.01) {
                $invoice->status = 'paid';
                $invoice->due_amount = 0;
            } else {
                $invoice->status = 'partial';
            }

            $invoice->save();

            // Create Payment Record
            \App\Models\InvoicePayment::create([
                'invoice_id' => $invoice->id,
                'amount' => $amount,
                'payment_method' => $validated['payment_method'],
                'notes' => $validated['notes'] ?? 'Settlement Payment',
                'payment_date' => now()
            ]);
        });

        return $invoice->load('payments');
    }
}
