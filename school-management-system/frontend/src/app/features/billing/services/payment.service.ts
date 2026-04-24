import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { Payment } from '../../../core/models/payment';

@Injectable({
  providedIn: 'root'
})
export class PaymentService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/payments`;

  getPayments(paramsObj?: { page?: number; limit?: number; offset?: number; [key: string]: string | number | boolean | null | undefined }): Observable<Payment[]> {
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

  getPayment(id: string): Observable<Payment> {
    return this.http.get<Payment>(`${this.apiUrl}/${id}`);
  }

  getParentPayments(paramsObj?: { page?: number; limit?: number; [key: string]: string | number | boolean | null | undefined }): Observable<Payment[]> {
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

  createPayment(payment: Partial<Payment>): Observable<Payment> {
    return this.http.post<unknown>(this.apiUrl, payment).pipe(map((response) => this.extractItem(response)));
  }

  updatePayment(id: string, payment: Partial<Payment>): Observable<Payment> {
    return this.http.put<unknown>(`${this.apiUrl}/admin/${id}`, payment).pipe(map((response) => this.extractItem(response)));
  }

  deletePayment(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  private extractList(response: unknown): Payment[] {
    if (Array.isArray(response)) return response as Payment[];
    if (!response || typeof response !== 'object') return [];

    const directData = (response as { data?: unknown }).data;
    if (Array.isArray(directData)) return directData as Payment[];
    if (directData && typeof directData === 'object') {
      const nestedData = (directData as { data?: unknown }).data;
      if (Array.isArray(nestedData)) return nestedData as Payment[];
    }

    return [];
  }

  private extractItem(response: unknown): Payment {
    if (response && typeof response === 'object' && 'data' in response) {
      const data = (response as { data?: unknown }).data;
      if (data) return data as Payment;
    }
    return response as Payment;
  }
}
