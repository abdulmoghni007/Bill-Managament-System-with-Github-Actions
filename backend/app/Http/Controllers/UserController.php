<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        // 1. Super Admin: See ALL users
        if ($user->hasRole('super_admin')) {
            return User::with(['roles', 'company'])->latest()->paginate(15);
        }

        // 2. Shop Manager: See ONLY users in their company (Employees)
        if ($user->hasRole('shop_manager')) {
            if (!$user->company_id)
                return response()->json(['data' => []]);

            return User::with('roles')
                ->where('company_id', $user->company_id)
                ->whereDoesntHave('roles', function ($query) {
                    $query->where('name', 'super_admin');
                })
                ->latest()
                ->paginate(15);
        }

        abort(403, 'Unauthorized access to user list.');
    }

    public function store(Request $request)
    {
        $creator = $request->user();

        // Validation
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:6',
            'role' => 'required|string|in:shop_manager,shop_employee,super_admin',
            // company_id is required only if creating manager as super_admin
            'company_id' => 'nullable|exists:companies,id'
        ]);

        return DB::transaction(function () use ($request, $creator) {
            $roleToAssign = $request->role;
            $companyId = null;

            // HIERARCHY LOGIC
            if ($creator->hasRole('super_admin')) {
                // Super Admin can create anyone
                // If creating Manager/Employee, specific company is optional (or required per business rule)
                $companyId = $request->company_id;
            } elseif ($creator->hasRole('shop_manager')) {
                // Shop Manager can ONLY create shop_employee
                if ($roleToAssign !== 'shop_employee') {
                    abort(403, 'Managers can only create Employees.');
                }
                // Must be assigned to Creator's Company
                $companyId = $creator->company_id;
            } else {
                abort(403, 'Unauthorized to create users.');
            }

            // Create User
            $newUser = User::create([
                'name' => $request->name,
                'email' => $request->email,
                'password' => Hash::make($request->password),
                'company_id' => $companyId,
            ]);

            // Assign Role
            $newUser->assignRole($roleToAssign);

            return $newUser->load('roles');
        });
    }

    public function update(Request $request, User $user)
    {
        $updater = $request->user();

        // Validation
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email,' . $user->id,
            'password' => 'nullable|string|min:6', // Password is optional for updates
            'role' => 'required|string|in:shop_manager,shop_employee,super_admin',
            'company_id' => 'nullable|exists:companies,id'
        ]);

        return DB::transaction(function () use ($request, $user, $updater, $validated) {
            $roleToAssign = $validated['role'];
            $companyId = null;

            // AUTHORIZATION: Check if updater has permission to update this user
            if ($updater->hasRole('super_admin')) {
                // Super Admin can update anyone
                $companyId = $validated['company_id'] ?? $user->company_id;
            } elseif ($updater->hasRole('shop_manager')) {
                // Shop Manager can only update employees in their company
                if ($user->company_id !== $updater->company_id) {
                    abort(403, 'Cannot update users from other companies.');
                }
                // Cannot update a super_admin
                if ($user->hasRole('super_admin')) {
                    abort(403, 'Unauthorized to update a Super Admin.');
                }
                if ($roleToAssign !== 'shop_employee') {
                    abort(403, 'Managers can only update Employees.');
                }
                $companyId = $updater->company_id;
            } else {
                abort(403, 'Unauthorized to update users.');
            }

            // Update User
            $updateData = [
                'name' => $validated['name'],
                'email' => $validated['email'],
                'company_id' => $companyId,
            ];

            // Only update password if provided
            if (!empty($validated['password'])) {
                $updateData['password'] = Hash::make($validated['password']);
            }

            $user->update($updateData);

            // Update Role if changed
            $currentRole = $user->roles->first()?->name;
            if ($currentRole !== $roleToAssign) {
                $user->syncRoles([$roleToAssign]);
            }

            return $user->load('roles', 'company');
        });
    }

    public function show(Request $request, User $user)
    {
        $viewer = $request->user();

        if ($viewer->hasRole('super_admin')) {
            return $user->load('roles', 'company');
        }

        if ($viewer->hasRole('shop_manager')) {
            if ($user->company_id !== $viewer->company_id || $user->hasRole('super_admin')) {
                abort(403, 'Unauthorized.');
            }
            return $user->load('roles', 'company');
        }

        // Shop Employees can only view themselves? or no one?
        // Usually employees don't manage users, so 403.
        if ($viewer->id === $user->id) {
            return $user->load('roles', 'company'); // Allow viewing self profile
        }

        abort(403, 'Unauthorized.');
    }
}
