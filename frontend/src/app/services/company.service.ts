import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Company {
    id?: number;
    name: string;
    email: string;
    phone?: string;
    address?: string;
    logo?: string;
    created_at?: string;
}

export interface PaginatedResponse<T> {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
}

@Injectable({
    providedIn: 'root'
})
export class CompanyService {
    private apiUrl = '/api/companies';

    private selectedCompanyIdSubject = new BehaviorSubject<number | null>(this.getStoredCompanyId());
    selectedCompanyId$ = this.selectedCompanyIdSubject.asObservable();

    constructor(private http: HttpClient) { }

    private getStoredCompanyId(): number | null {
        const stored = localStorage.getItem('selectedCompanyId');
        return stored ? +stored : null;
    }

    setSelectedCompanyId(id: number | null) {
        if (id) {
            localStorage.setItem('selectedCompanyId', id.toString());
        } else {
            localStorage.removeItem('selectedCompanyId');
        }
        this.selectedCompanyIdSubject.next(id);
    }

    getSelectedCompanyId(): number | null {
        return this.selectedCompanyIdSubject.value;
    }

    getCompanies(page: number = 1, perPage: number = 10): Observable<PaginatedResponse<Company>> {
        let params = new HttpParams().set('page', page).set('per_page', perPage);
        return this.http.get<PaginatedResponse<Company>>(this.apiUrl, { params });
    }

    getAllCompanies(): Observable<Company[]> {
        return this.http.get<PaginatedResponse<Company>>(this.apiUrl, { params: { per_page: 999 } }) // Temp hack to get all
            .pipe(map(res => res.data));
    }

    getCompany(id: number): Observable<Company> {
        return this.http.get<Company>(`${this.apiUrl}/${id}`);
    }

    createCompany(company: Company): Observable<Company> {
        return this.http.post<Company>(this.apiUrl, company);
    }

    updateCompany(id: number, company: Company): Observable<Company> {
        return this.http.put<Company>(`${this.apiUrl}/${id}`, company);
    }

    setCompany(id: number): Observable<any> {
        return this.http.post('/api/user/set-company', { company_id: id });
    }

    deleteCompany(id: number): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
    }

    updateSettings(data: any): Observable<any> {
        return this.http.post('https://erp.afislabs.store/api/companies/update-settings', data);
    }
}
