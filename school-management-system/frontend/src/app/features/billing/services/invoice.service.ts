import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { Invoice } from '../../../core/models/invoice';

@Injectable({
  providedIn: 'root'
})
export class InvoiceService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/invoices`;

  getInvoices(paramsObj?: { page?: number; limit?: number; offset?: number; [key: string]: string | number | boolean | null | undefined }): Observable<Invoice[]> {
    let params = new HttpParams();
    if (paramsObj) {
      Object.keys(paramsObj).forEach(key => {
        if (paramsObj[key] !== null && paramsObj[key] !== undefined) {
          params = params.set(key, String(paramsObj[key]));
        }
      });
    }
    return this.http.get<unknown>(`${this.apiUrl}/admin`, { params }).pipe(map((response) => this.extractList(response)));
  }

  getInvoice(id: string): Observable<Invoice> {
    return this.http.get<Invoice>(`${this.apiUrl}/${id}`);
  }

  getParentInvoices(paramsObj?: { page?: number; limit?: number; [key: string]: string | number | boolean | null | undefined }): Observable<Invoice[]> {
    let params = new HttpParams();
    if (paramsObj) {
      Object.keys(paramsObj).forEach((key) => {
        if (paramsObj[key] !== null && paramsObj[key] !== undefined) {
          params = params.set(key, String(paramsObj[key]));
        }
      });
    }

    return this.http.get<unknown>(`${this.apiUrl}/parent`, { params }).pipe(map((response) => this.extractList(response)));
  }

  createInvoice(invoice: Partial<Invoice>): Observable<Invoice> {
    return this.http.post<unknown>(`${this.apiUrl}/admin`, invoice).pipe(map((response) => this.extractItem(response)));
  }

  updateInvoice(id: string, invoice: Partial<Invoice>): Observable<Invoice> {
    return this.http.put<unknown>(`${this.apiUrl}/admin/${id}`, invoice).pipe(map((response) => this.extractItem(response)));
  }

  deleteInvoice(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/admin/${id}`);
  }

  private extractList(response: unknown): Invoice[] {
    if (Array.isArray(response)) return response as Invoice[];
    if (!response || typeof response !== 'object') return [];

    const directData = (response as { data?: unknown }).data;
    if (Array.isArray(directData)) return directData as Invoice[];
    if (directData && typeof directData === 'object') {
      const nestedData = (directData as { data?: unknown }).data;
      if (Array.isArray(nestedData)) return nestedData as Invoice[];
    }

    return [];
  }

  private extractItem(response: unknown): Invoice {
    if (response && typeof response === 'object' && 'data' in response) {
      const data = (response as { data?: unknown }).data;
      if (data) return data as Invoice;
    }
    return response as Invoice;
  }
}
