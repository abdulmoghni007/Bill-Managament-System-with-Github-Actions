<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\Product;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class ReportController extends Controller
{
    public function getDashboardStats(Request $request)
    {
        $user = $request->user();
        $companyId = $user->company_id;

        // Fallback for Super Admin
        if (!$companyId && ($user->hasRole('super_admin') || $user->roles()->where('name', 'super_admin')->exists())) {
            $headerId = $request->header('X-Company-ID');
            $companyId = ($headerId && $headerId !== 'null') ? (int) $headerId : \App\Models\Company::first()?->id;
        }

        if (!$companyId) {
            return response()->json(['message' => 'No company context'], 400);
        }

        $today = Carbon::today();
        $startOfMonth = Carbon::now()->startOfMonth();

        // 1. Total Sales (Today & Month)
        $todaySales = Invoice::where('company_id', $user->company_id)
            ->where('status', 'paid')
            ->whereDate('created_at', $today)
            ->sum('final_amount');

        $monthSales = Invoice::where('company_id', $user->company_id)
            ->where('status', 'paid')
            ->where('created_at', '>=', $startOfMonth)
            ->sum('final_amount');

        // 2. Count Invoices
        $todayInvoices = Invoice::where('company_id', $user->company_id)
            ->where('status', 'paid')
            ->whereDate('created_at', $today)
            ->count();

        // 3. Low Stock Products
        $lowStockCount = Product::where('company_id', $user->company_id)
            ->where('quantity', '<=', 5)
            ->count();

        // 4. Total Due (Unpaid + Partial)
        $totalDue = Invoice::where('company_id', $user->company_id)
            ->whereIn('status', ['unpaid', 'partial'])
            ->sum('due_amount');

        // 5. Overdue Amount
        $overdueAmount = Invoice::where('company_id', $user->company_id)
            ->whereIn('status', ['unpaid', 'partial'])
            ->where('due_date', '<', Carbon::today())
            ->sum('due_amount');

        // 6. Sales Chart Data (Last 7 Days)
        $chartLogic = Invoice::where('company_id', $user->company_id)
            ->where('status', 'paid')
            ->where('created_at', '>=', Carbon::now()->subDays(7))
            ->select(
                DB::raw('DATE(created_at) as date'),
                DB::raw('SUM(final_amount) as total')
            )
            ->groupBy('date')
            ->orderBy('date', 'asc')
            ->get();

        $chartLabels = [];
        $chartData = [];

        // Fill in missing days
        for ($i = 6; $i >= 0; $i--) {
            $date = Carbon::now()->subDays($i)->format('Y-m-d');
            $chartLabels[] = Carbon::now()->subDays($i)->format('M d'); // e.g. "Feb 07"

            $dayData = $chartLogic->firstWhere('date', $date);
            $chartData[] = $dayData ? $dayData->total : 0;
        }

        return response()->json([
            'today_sales' => $todaySales,
            'month_sales' => $monthSales,
            'today_invoices' => $todayInvoices,
            'low_stock_count' => $lowStockCount,
            'total_due' => $totalDue,
            'overdue_amount' => $overdueAmount,
            'chart' => [
                'labels' => $chartLabels,
                'data' => $chartData
            ]
        ]);
    }

    public function getCustomReport(Request $request)
    {
        $user = $request->user();
        $companyId = $user->company_id;

        // Fallback for Super Admin
        if (!$companyId && ($user->hasRole('super_admin') || $user->roles()->where('name', 'super_admin')->exists())) {
            $headerId = $request->header('X-Company-ID');
            $companyId = ($headerId && $headerId !== 'null') ? (int) $headerId : \App\Models\Company::first()?->id;
        }

        if (!$companyId) {
            abort(400, 'No company context');
        }

        $request->validate([
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date'
        ]);

        $start = Carbon::parse($request->start_date)->startOfDay();
        $end = Carbon::parse($request->end_date)->endOfDay();

        $invoices = Invoice::with(['user']) // Eager load user/cashier if needed
            ->where('company_id', $user->company_id)
            ->where('status', 'paid')
            ->whereBetween('created_at', [$start, $end])
            ->orderBy('created_at', 'desc')
            ->get();

        $totalSales = $invoices->sum('final_amount');
        $count = $invoices->count();

        return response()->json([
            'data' => $invoices,
            'summary' => [
                'total_sales' => $totalSales,
                'count' => $count
            ],
            'chart' => $this->getChartData($user->company_id, $start, $end)
        ]);
    }

    private function getChartData($companyId, $start, $end)
    {
        $chartLogic = Invoice::where('company_id', $companyId)
            ->where('status', 'paid')
            ->whereBetween('created_at', [$start, $end])
            ->select(
                DB::raw('DATE(created_at) as date'),
                DB::raw('SUM(final_amount) as total')
            )
            ->groupBy('date')
            ->orderBy('date', 'asc')
            ->get();

        $labels = [];
        $data = [];

        $period = new \DatePeriod(
            $start->copy(),
            new \DateInterval('P1D'),
            $end->copy()->modify('+1 day') // Include end date safely
        );

        foreach ($period as $date) {
            $dateStr = $date->format('Y-m-d');
            $labels[] = $date->format('M d');

            $dayData = $chartLogic->firstWhere('date', $dateStr);
            $data[] = $dayData ? $dayData->total : 0;
        }

        return ['labels' => $labels, 'data' => $data];
    }
}
