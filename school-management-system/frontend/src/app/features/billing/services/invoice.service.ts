import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { Invoice } from '../../../core/models/invoice';
import { buildParams, extractItem, extractList } from './billing-response';

@Injectable({
  providedIn: 'root'
})
export class InvoiceService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/invoices`;

  getInvoices(paramsObj?: { page?: number; limit?: number; offset?: number; [key: string]: string | number | boolean | null | undefined }): Observable<Invoice[]> {
    return this.http.get<unknown>(`${this.apiUrl}/admin`, { params: buildParams(paramsObj) }).pipe(map(extractList<Invoice>));
  }

  getInvoice(id: string): Observable<Invoice> {
    return this.http.get<Invoice>(`${this.apiUrl}/${id}`);
  }

  getParentInvoices(paramsObj?: { page?: number; limit?: number; [key: string]: string | number | boolean | null | undefined }): Observable<Invoice[]> {
    return this.http.get<unknown>(`${this.apiUrl}/parent`, { params: buildParams(paramsObj) }).pipe(map(extractList<Invoice>));
  }

  createInvoice(invoice: Partial<Invoice>): Observable<Invoice> {
    return this.http.post<unknown>(`${this.apiUrl}/admin`, invoice).pipe(map(extractItem<Invoice>));
  }

  updateInvoice(id: string, invoice: Partial<Invoice>): Observable<Invoice> {
    return this.http.put<unknown>(`${this.apiUrl}/admin/${id}`, invoice).pipe(map(extractItem<Invoice>));
  }

  deleteInvoice(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/admin/${id}`);
  }

}
