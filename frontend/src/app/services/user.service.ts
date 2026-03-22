import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class UserService {
    private apiUrl = 'https://erp.afislabs.store/api/users';

    constructor(private http: HttpClient) { }

    getUsers(page: number = 1): Observable<any> {
        return this.http.get(`${this.apiUrl}?page=${page}`);
    }

    getUser(id: number): Observable<any> {
        return this.http.get(`${this.apiUrl}/${id}`);
    }

    createUser(userData: any): Observable<any> {
        return this.http.post(this.apiUrl, userData);
    }

    updateUser(id: number, userData: any): Observable<any> {
        return this.http.put(`${this.apiUrl}/${id}`, userData);
    }

    deleteUser(id: number): Observable<any> {
        return this.http.delete(`${this.apiUrl}/${id}`);
    }
}
