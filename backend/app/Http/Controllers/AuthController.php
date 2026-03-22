<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\User;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        if (!Auth::attempt($validated)) {
            return response()->json(['message' => 'Invalid credentials'], 401);
        }

        $user = User::where('email', $validated['email'])->first();
        $user->load('roles'); // Load roles relationship
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'access_token' => $token,
            'token_type' => 'Bearer',
            'user' => $user
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out successfully']);
    }

    public function setCompany(Request $request)
    {
        $user = $request->user();

        // Only super_admin can switch companies
        if (!$user->hasRole('super_admin')) {
            return response()->json([
                'message' => 'Unauthorized. Only Super Admins can switch companies.'
            ], 403);
        }

        $validated = $request->validate([
            'company_id' => 'required|exists:companies,id',
        ]);

        $user->update(['company_id' => $validated['company_id']]);

        return response()->json($user->load('roles', 'company'));
    }
}
