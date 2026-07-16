import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { Payment } from '../../../core/models/payment';
import { buildParams, extractItem, extractList } from './billing-response';

@Injectable({
  providedIn: 'root'
})
export class PaymentService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/payments`;

  getPayments(paramsObj?: { page?: number; limit?: number; offset?: number; [key: string]: string | number | boolean | null | undefined }): Observable<Payment[]> {
    return this.http.get<unknown>(`${this.apiUrl}/admin`, { params: buildParams(paramsObj) }).pipe(map(extractList<Payment>));
  }

  getPayment(id: string): Observable<Payment> {
    return this.http.get<Payment>(`${this.apiUrl}/${id}`);
  }

  getParentPayments(paramsObj?: { page?: number; limit?: number; [key: string]: string | number | boolean | null | undefined }): Observable<Payment[]> {
    return this.http.get<unknown>(`${this.apiUrl}/parent`, { params: buildParams(paramsObj) }).pipe(map(extractList<Payment>));
  }

  createPayment(payment: Partial<Payment>): Observable<Payment> {
    return this.http.post<unknown>(this.apiUrl, payment).pipe(map(extractItem<Payment>));
  }

  updatePayment(id: string, payment: Partial<Payment>): Observable<Payment> {
    return this.http.put<unknown>(`${this.apiUrl}/admin/${id}`, payment).pipe(map(extractItem<Payment>));
  }

  deletePayment(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

}
