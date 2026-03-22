<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use Illuminate\Support\Facades\Hash;
use App\Models\Company;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Reset cached roles and permissions
        app()[\Spatie\Permission\PermissionRegistrar::class]->forgetCachedPermissions();

        // 1. Create Permissions
        $permissions = [
            'manage_users',      // Create/Edit Users
            'manage_inventory',  // Restock/Adjust
            'view_reports',      // See Charts
            'manage_settings',   // Company details
            'pos_access',        // Make Sales
        ];

        foreach ($permissions as $permission) {
            Permission::firstOrCreate(['name' => $permission]);
        }

        // 2. Create Roles and Assign Permissions

        // Super Admin (System Owner)
        $superAdminRole = Role::firstOrCreate(['name' => 'super_admin']);
        $superAdminRole->givePermissionTo(Permission::all());

        // Shop Manager (Company Owner / Manager)
        $managerRole = Role::firstOrCreate(['name' => 'shop_manager']);
        $managerRole->givePermissionTo(['manage_users', 'manage_inventory', 'view_reports', 'pos_access']);

        // Shop Employee (Cashier)
        $employeeRole = Role::firstOrCreate(['name' => 'shop_employee']);
        $employeeRole->givePermissionTo(['manage_inventory', 'pos_access']); // Can sell and adjust stock if needed, or maybe restrict adjustment?
        // Let's keep it simple: Employee can Sell. Manager can audit.

        // 3. Create Default Super Admin User
        $superAdmin = User::firstOrCreate(
            ['email' => 'admin@admin.com'],
            [
                'name' => 'Super Admin',
                'password' => Hash::make('password'),
                // company_id is null for Super Admin initially, or they create one later
            ]
        );
        $superAdmin->assignRole('super_admin');

        // Optional: Create a Demo Company and Manager for testing
        $company = Company::firstOrCreate(
            ['name' => 'Demo Supermarket'],
            ['address' => '123 Test St', 'phone' => '555-0000']
        );

        $manager = User::firstOrCreate(
            ['email' => 'manager@demo.com'],
            [
                'name' => 'Manager Dave',
                'password' => Hash::make('password'),
                'company_id' => $company->id
            ]
        );
        $manager->assignRole('shop_manager');

        $employee = User::firstOrCreate(
            ['email' => 'employee@demo.com'],
            [
                'name' => 'Cashier Bob',
                'password' => Hash::make('password'),
                'company_id' => $company->id
            ]
        );
        $employee->assignRole('shop_employee');
    }
}
