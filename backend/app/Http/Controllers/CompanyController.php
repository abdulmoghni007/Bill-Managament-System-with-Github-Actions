<?php

namespace App\Http\Controllers;

use App\Models\Company;
use Illuminate\Http\Request;

use App\Http\Requests\Company\StoreCompanyRequest;
use App\Http\Requests\Company\UpdateCompanyRequest;

class CompanyController extends Controller
{
    public function index(Request $request)
    {
        // Only super_admin can view all companies
        if (!$request->user()->hasRole('super_admin')) {
            return response()->json([
                'message' => 'Unauthorized. Only Super Admins can view companies.'
            ], 403);
        }

        $perPage = $request->get('per_page', 15);
        $companies = Company::paginate($perPage);
        return response()->json($companies);
    }

    public function store(Request $request)
    {
        // Only super_admin can create companies
        if (!$request->user()->hasRole('super_admin')) {
            return response()->json([
                'message' => 'Unauthorized. Only Super Admins can create companies.'
            ], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'nullable|email',
            'phone' => 'nullable|string',
            'address' => 'nullable|string',
            'logo' => 'nullable|string',
        ]);

        $company = Company::create($validated);
        return response()->json($company, 201);
    }

    public function show(Request $request, Company $company)
    {
        $user = $request->user();
        if ($user->hasRole('super_admin') || ($user->company_id === $company->id)) {
            return $company;
        }
        abort(403);
    }

    public function update(UpdateCompanyRequest $request, Company $company)
    {
        if (!$request->user()->hasRole('super_admin')) {
            abort(403, 'Only Super Admin can update company details (use settings for managers).');
        }
        $company->update($request->validated());
        return $company;
    }

    public function destroy(Request $request, Company $company)
    {
        if (!$request->user()->hasRole('super_admin')) {
            abort(403, 'Only Super Admin can delete companies.');
        }
        $company->delete();
        return response()->noContent();
    }

    public function updateSettings(Request $request)
    {
        $user = $request->user();
        if (!$user->company_id) {
            return response()->json(['message' => 'User does not belong to a company.'], 400);
        }

        // Check if user is shop manager or super admin
        if (!$user->hasRole(['super_admin', 'shop_manager'])) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $company = Company::findOrFail($user->company_id);

        $validated = $request->validate([
            'invoice_prefix' => 'nullable|string|max:10',
            'invoice_starting_number' => 'nullable|integer|min:1',
            'terms_and_conditions' => 'nullable|string',
            'footer_notes' => 'nullable|string',
            'gst_number' => 'nullable|string|max:20',
            'logo' => 'nullable|string' // Allow logo update here too
        ]);

        $company->update($validated);
        return $company;
    }
}
