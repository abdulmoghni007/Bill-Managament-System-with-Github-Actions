<?php

namespace App\Http\Controllers;

use App\Models\Category;
use Illuminate\Http\Request;
use App\Http\Requests\Category\StoreCategoryRequest;
use App\Http\Requests\Category\UpdateCategoryRequest;

class CategoryController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        if ($user->company_id) {
            return Category::where('company_id', $user->company_id)->latest()->get();
        }
        // If no company assigned, return empty list (Strict Tenancy)
        // Or if Super Admin without company selected, show nothing to force selection
        return [];
    }

    public function store(StoreCategoryRequest $request)
    {
        $data = $request->validated();
        // Fallback: If no company assigned to user, maybe use a default or first company?
        // Ideally user MUST have a company.
        $data['company_id'] = $request->user()->company_id ?? 1; // Temporary fix: default to 1 if null

        $category = Category::create($data);
        return response()->json($category, 201);
    }

    public function show(Request $request, Category $category)
    {
        if ($category->company_id !== $request->user()->company_id) {
            abort(403);
        }
        return $category;
    }

    public function update(UpdateCategoryRequest $request, Category $category)
    {
        if ($category->company_id !== $request->user()->company_id) {
            abort(403);
        }
        $category->update($request->validated());
        return $category;
    }

    public function destroy(Request $request, Category $category)
    {
        if ($category->company_id !== $request->user()->company_id) {
            abort(403);
        }
        $category->delete();
        return response()->noContent();
    }
}
