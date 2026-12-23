import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface LeaveRequest {
  id?: string;
  user_id?: string;
  student_id?: string;
  start_date: string;
  end_date: string;
  reason: string;
  status?: 'pending' | 'approved' | 'rejected';
  doctor_note_url?: string;
  review_comment?: string;
  reviewed_by?: string;
  reviewed_at?: string;
  created_at?: string;
}

interface ApiEnvelope<T> {
  data?: T;
}

@Injectable({
  providedIn: 'root'
})
export class LeaveService {
  private readonly api = inject(ApiService);

  getLeaveRequests(): Observable<LeaveRequest[]> {
    return this.api.get<ApiEnvelope<LeaveRequest[]>>('/leave-requests').pipe(
      map((response) => (Array.isArray(response.data) ? response.data : []))
    );
  }

  getLeaveRequest(id: string): Observable<LeaveRequest> {
    return this.api.get<LeaveRequest | ApiEnvelope<LeaveRequest>>(`/leave-requests/${id}`).pipe(
      map((response) => this.extractItem(response))
    );
  }

  createLeaveRequest(data: Partial<LeaveRequest>): Observable<LeaveRequest> {
    return this.api.post<LeaveRequest | ApiEnvelope<LeaveRequest>>('/leave-requests', data).pipe(
      map((response) => this.extractItem(response))
    );
  }

  updateLeaveRequest(id: string, data: Partial<LeaveRequest>): Observable<LeaveRequest> {
    return this.api.put<LeaveRequest | ApiEnvelope<LeaveRequest>>(`/leave-requests/${id}`, data).pipe(
      map((response) => this.extractItem(response))
    );
  }

  deleteLeaveRequest(id: string): Observable<void> {
    return this.api.delete<void>(`/leave-requests/${id}`);
  }

  private extractItem(response: LeaveRequest | ApiEnvelope<LeaveRequest>): LeaveRequest {
    if (response && typeof response === 'object' && 'data' in response && response.data) {
      return response.data;
    }
    return response as LeaveRequest;
  }
}

