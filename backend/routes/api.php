<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CompanyController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\InvoiceController;
use App\Http\Controllers\UnitController;

Route::post('/login', [AuthController::class, 'login']);

Route::middleware(['auth:sanctum', \App\Http\Middleware\CompanyContext::class])->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', function (Request $request) {
        return $request->user()->load('roles');
    });
    Route::post('/user/set-company', [AuthController::class, 'setCompany']);

    Route::post('/companies/update-settings', [CompanyController::class, 'updateSettings']);
    Route::apiResource('companies', CompanyController::class);
    Route::apiResource('categories', CategoryController::class);
    Route::apiResource('products', ProductController::class);
    Route::post('invoices/{id}/cancel', [InvoiceController::class, 'cancel']);
    Route::post('invoices/{id}/items/{itemId}/return', [InvoiceController::class, 'returnItem']);
    Route::post('invoices/{id}/payment', [InvoiceController::class, 'addPayment']);
    Route::apiResource('invoices', InvoiceController::class);
    Route::apiResource('units', UnitController::class);

    // Reports
    Route::get('/reports/dashboard', [App\Http\Controllers\ReportController::class, 'getDashboardStats']);
    Route::post('/reports/custom', [App\Http\Controllers\ReportController::class, 'getCustomReport']);

    // Inventory
    Route::post('/inventory/add-stock', [App\Http\Controllers\InventoryController::class, 'addStock']);
    Route::get('/inventory/history/{productId}', [App\Http\Controllers\InventoryController::class, 'getHistory']);

    // User Management
    Route::apiResource('users', \App\Http\Controllers\UserController::class);
});
