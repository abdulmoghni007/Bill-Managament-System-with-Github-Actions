<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\Request;
use App\Http\Requests\Product\StoreProductRequest;
use App\Http\Requests\Product\UpdateProductRequest;

class ProductController extends Controller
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
            $query = Product::with(['category', 'unitRel'])->where('company_id', $companyId);

            // Search
            if ($request->has('search') && $request->search != '') {
                $search = $request->search;
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('sku', 'like', "%{$search}%");
                });
            }

            // Category Filter (Name)
            if ($request->has('category') && $request->category != '') {
                $cat = $request->category;
                $query->whereHas('category', function ($q) use ($cat) {
                    $q->where('name', 'like', "%{$cat}%");
                });
            }

            // Price Filter
            if ($request->has('price') && $request->price != '') {
                $query->where('price', 'like', "%{$request->price}%");
            }

            // Stock Filter
            if ($request->has('stock') && $request->stock != '') {
                $query->where('quantity', 'like', "%{$request->stock}%");
            }

            // Date Filters
            if ($request->has('start_date') && $request->start_date != '') {
                $query->whereDate('created_at', '>=', $request->start_date);
            }
            if ($request->has('end_date') && $request->end_date != '') {
                $query->whereDate('created_at', '<=', $request->end_date);
            }

            return $query->latest()->paginate(10);
        }
        // Strict tenancy: Return empty if no company selected
        return response()->json(['data' => []]);
    }

    public function store(StoreProductRequest $request)
    {
        $data = $request->validated();
        $data['company_id'] = $request->user()->company_id;

        if (!$data['company_id']) {
            abort(400, 'Company context is required. Please select a company.');
        }

        // Populate legacy 'unit' field based on 'unit_id'
        $unit = \App\Models\Unit::find($data['unit_id']);
        if ($unit) {
            $data['unit'] = $unit->symbol;
        }

        $product = Product::create($data);
        return response()->json($product, 201);
    }

    public function show(Request $request, Product $product)
    {
        if ($product->company_id !== $request->user()->company_id) {
            abort(403, 'Unauthorized action.');
        }
        return $product->load('category');
    }

    public function update(UpdateProductRequest $request, Product $product)
    {
        if ($product->company_id !== $request->user()->company_id) {
            abort(403, 'Unauthorized action.');
        }

        $data = $request->validated();

        // Populate legacy 'unit' field based on 'unit_id'
        if (isset($data['unit_id'])) {
            $unit = \App\Models\Unit::find($data['unit_id']);
            if ($unit) {
                $data['unit'] = $unit->symbol;
            }
        }

        $product->update($data);
        return $product;
    }

    public function destroy(Request $request, Product $product)
    {
        if ($product->company_id !== $request->user()->company_id) {
            abort(403, 'Unauthorized action.');
        }

        $product->delete();
        return response()->noContent();
    }
}
