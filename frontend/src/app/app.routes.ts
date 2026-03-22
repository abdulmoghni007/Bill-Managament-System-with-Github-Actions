import { Routes, Router } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { roleGuard } from './guards/role.guard';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { MainLayoutComponent } from './layouts/main-layout/main-layout.component';
import { inject } from '@angular/core';
import { AuthService } from './services/auth.service';
import { CompanyListComponent } from './pages/companies/company-list/company-list.component';
import { CompanyFormComponent } from './pages/companies/company-form/company-form.component';
import { CategoryListComponent } from './pages/categories/category-list/category-list.component';
import { CategoryFormComponent } from './pages/categories/category-form/category-form.component';
import { ProductListComponent } from './pages/products/product-list/product-list.component';
import { ProductFormComponent } from './pages/products/product-form/product-form.component';
import { InvoiceListComponent } from './pages/invoices/invoice-list/invoice-list.component';
import { InvoiceCreateComponent } from './pages/invoices/invoice-create/invoice-create.component';
import { InvoiceDetailComponent } from './pages/invoices/invoice-detail/invoice-detail.component';
import { SalesReportComponent } from './pages/reports/sales-report/sales-report.component';
import { ProductHistoryComponent } from './pages/products/product-history/product-history.component';
import { UserListComponent } from './pages/users/user-list/user-list.component';
import { UserFormComponent } from './pages/users/user-form/user-form.component';
import { UnitListComponent } from './pages/units/unit-list/unit-list.component';
import { UnitFormComponent } from './pages/units/unit-form/unit-form.component';
import { CompanySettingsComponent } from './pages/settings/company-settings/company-settings.component';
import { DueListComponent } from './pages/invoices/due-list/due-list.component';

const authGuard = () => {
    const authService = inject(AuthService);
    const router = inject(Router);
    if (authService.isLoggedIn()) {
        return true;
    }
    return router.createUrlTree(['/login']);
};

export const routes: Routes = [
    { path: 'login', component: LoginComponent },
    {
        path: '',
        component: MainLayoutComponent,
        canActivate: [authGuard],
        children: [
            { path: 'dashboard', component: DashboardComponent },

            // Company Management (Super Admin)
            { path: 'companies', component: CompanyListComponent, canActivate: [roleGuard], data: { roles: ['super_admin'] } },
            { path: 'companies/new', component: CompanyFormComponent, canActivate: [roleGuard], data: { roles: ['super_admin'] } },
            { path: 'companies/:id/edit', component: CompanyFormComponent, canActivate: [roleGuard], data: { roles: ['super_admin'] } },

            { path: 'categories', component: CategoryListComponent },
            { path: 'categories/new', component: CategoryFormComponent },
            { path: 'categories/:id/edit', component: CategoryFormComponent },

            { path: 'products', component: ProductListComponent },
            { path: 'products/new', component: ProductFormComponent },
            { path: 'products/:id/edit', component: ProductFormComponent },
            { path: 'products/:id/history', component: ProductHistoryComponent },

            // Unit Management (Super Admin)
            { path: 'units', component: UnitListComponent, canActivate: [roleGuard], data: { roles: ['super_admin'] } },
            { path: 'units/new', component: UnitFormComponent, canActivate: [roleGuard], data: { roles: ['super_admin'] } },
            { path: 'units/:id/edit', component: UnitFormComponent, canActivate: [roleGuard], data: { roles: ['super_admin'] } },

            { path: 'invoices', component: InvoiceListComponent },
            { path: 'invoices/due', component: DueListComponent },
            { path: 'invoices/new', component: InvoiceCreateComponent },
            { path: 'invoices/:id', component: InvoiceDetailComponent },

            { path: 'reports/sales', component: SalesReportComponent },

            // User Management (Super Admin, Shop Manager)
            { path: 'users', component: UserListComponent, canActivate: [roleGuard], data: { roles: ['super_admin', 'shop_manager'] } },
            { path: 'users/new', component: UserFormComponent, canActivate: [roleGuard], data: { roles: ['super_admin', 'shop_manager'] } },
            { path: 'users/edit/:id', component: UserFormComponent, canActivate: [roleGuard], data: { roles: ['super_admin', 'shop_manager'] } },

            // Settings (Super Admin, Shop Manager)
            { path: 'settings/company', component: CompanySettingsComponent, canActivate: [roleGuard], data: { roles: ['super_admin', 'shop_manager'] } },

            { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
        ]
    },
    { path: '**', redirectTo: '/login' }
];
