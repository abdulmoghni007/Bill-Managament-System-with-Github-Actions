import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class InvoiceService {
    private apiUrl = 'https://erp.afislabs.store/api/invoices';

    constructor(private http: HttpClient) { }

    getInvoices(page: number = 1, filters: any = {}): Observable<any> {
        let params = new HttpParams().set('page', page);
        if (filters.status) params = params.set('status', filters.status);
        if (filters.due_gt_zero) params = params.set('due_gt_zero', '1');
        return this.http.get(`${this.apiUrl}`, { params });
    }

    addPayment(id: number, paymentData: any): Observable<any> {
        return this.http.post(`${this.apiUrl}/${id}/payment`, paymentData);
    }

    getInvoice(id: number): Observable<any> {
        return this.http.get(`${this.apiUrl}/${id}`);
    }

    createInvoice(invoiceData: any): Observable<any> {
        return this.http.post(this.apiUrl, invoiceData);
    }

    cancelInvoice(id: number): Observable<any> {
        return this.http.post(`${this.apiUrl}/${id}/cancel`, {});
    }

    returnItem(invoiceId: number, itemId: number, quantity: number, refundAmount?: number): Observable<any> {
        return this.http.post(`${this.apiUrl}/${invoiceId}/items/${itemId}/return`, { quantity, refund_amount: refundAmount });
    }
}
