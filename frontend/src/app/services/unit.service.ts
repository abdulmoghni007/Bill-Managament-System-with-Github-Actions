import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Unit {
    id: number;
    name: string;
    symbol: string;
    type: 'weight' | 'volume' | 'length' | 'piece';
    conversion_factor: number;
    is_base: boolean;
}

@Injectable({
    providedIn: 'root'
})
export class UnitService {
    private apiUrl = 'https://erp.afislabs.store/api/units';

    constructor(private http: HttpClient) { }

    getUnits(): Observable<Unit[]> {
        return this.http.get<Unit[]>(this.apiUrl);
    }

    createUnit(unit: Unit): Observable<Unit> {
        return this.http.post<Unit>(this.apiUrl, unit);
    }

    updateUnit(id: number, unit: Unit): Observable<Unit> {
        return this.http.put<Unit>(`${this.apiUrl}/${id}`, unit);
    }

    deleteUnit(id: number): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
    }
}
