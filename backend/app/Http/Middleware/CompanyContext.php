<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use App\Models\Company;

class CompanyContext
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (!$user) {
            return $next($request);
        }

        $headerCompanyId = $request->header('X-Company-ID');

        // Robust check for super_admin role
        $isSuperAdmin = $user->roles()->where('name', 'super_admin')->exists()
            || $user->hasRole('super_admin');

        if ($isSuperAdmin) {
            if ($headerCompanyId && $headerCompanyId !== 'null') {
                // Override from header (preferred for switching)
                $user->company_id = (int) $headerCompanyId;
            } elseif (!$user->company_id) {
                // Fallback to first company if no ID is assigned or passed
                $firstCompany = Company::first();
                if ($firstCompany) {
                    $user->company_id = $firstCompany->id;
                }
            }

            // Sync with Auth facade to ensure other parts of the app see the changes
            Auth::setUser($user);
        }

        return $next($request);
    }
}
