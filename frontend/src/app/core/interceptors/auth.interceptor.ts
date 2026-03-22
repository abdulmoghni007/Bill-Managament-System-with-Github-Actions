import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../../services/auth.service';

import { CompanyService } from '../../services/company.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const authService = inject(AuthService);
    const companyService = inject(CompanyService);

    const token = authService.getToken();
    const companyId = companyService.getSelectedCompanyId();

    let headers = {};
    if (token) {
        headers = { Authorization: `Bearer ${token}` };
    }
    if (companyId) {
        headers = { ...headers, 'X-Company-ID': companyId.toString() };
    }

    if (Object.keys(headers).length > 0) {
        const cloned = req.clone({ setHeaders: headers });
        return next(cloned);
    }

    return next(req);
};
