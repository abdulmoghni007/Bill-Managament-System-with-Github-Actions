import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Category } from './category.service';
import { Company } from './company.service';

export interface Product {
    id: number;
    company_id: number;
    category_id: number;
    name: string;
    description?: string;
    price: number;
    quantity: number;
    unit?: string; // Legacy string
    unit_id?: number; // New ID
    sku?: string;
    alert_quantity?: number;
    image?: string;
    category?: {
        id: number;
        name: string;
    };
    unitRel?: {
        id: number;
        symbol: string;
        name: string;
    };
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
export class ProductService {
    private apiUrl = 'https://erp.afislabs.store/api/products';

    constructor(private http: HttpClient) { }

    getProducts(page: number = 1, perPage: number = 10, search: string = '', category: string = '', price: string = '', stock: string = '', startDate: string = '', endDate: string = ''): Observable<PaginatedResponse<Product>> {
        let params = new HttpParams()
            .set('page', page)
            .set('per_page', perPage);

        if (search) params = params.set('search', search);
        if (category) params = params.set('category', category);
        if (price) params = params.set('price', price);
        if (stock) params = params.set('stock', stock);
        if (startDate) params = params.set('start_date', startDate);
        if (endDate) params = params.set('end_date', endDate);

        return this.http.get<PaginatedResponse<Product>>(this.apiUrl, { params });
    }

    getProduct(id: number): Observable<Product> {
        return this.http.get<Product>(`${this.apiUrl}/${id}`);
    }

    createProduct(product: Product): Observable<Product> {
        return this.http.post<Product>(this.apiUrl, product);
    }

    updateProduct(id: number, product: Product): Observable<Product> {
        return this.http.put<Product>(`${this.apiUrl}/${id}`, product);
    }

    deleteProduct(id: number): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
    }

    // Inventory Management
    addStock(productId: number, quantity: number, reason: string, notes?: string): Observable<any> {
        return this.http.post('https://erp.afislabs.store/api/inventory/add-stock', {
            product_id: productId,
            quantity,
            reason,
            notes
        });
    }

    getHistory(productId: number): Observable<any> {
        return this.http.get(`https://erp.afislabs.store/api/inventory/history/${productId}`);
    }
}
