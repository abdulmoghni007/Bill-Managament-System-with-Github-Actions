import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class DashboardService {
    private apiUrl = 'https://erp.afislabs.store/api/reports/dashboard';

    constructor(private http: HttpClient) { }

    getStats(): Observable<any> {
        return this.http.get(this.apiUrl);
    }

    getCustomReport(start: string, end: string): Observable<any> {
        return this.http.post('https://erp.afislabs.store/api/reports/custom', { start_date: start, end_date: end });
    }
}
