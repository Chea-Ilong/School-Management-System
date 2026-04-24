import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

type PrimitiveParam = string | number | boolean;

export interface DirectMessageUser {
  id: string;
  first_name: string;
  last_name: string;
  role: string;
}

export interface DirectMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  subject?: string;
  message_body: string;
  is_read: boolean;
  created_at?: string;
  sender?: DirectMessageUser;
  receiver?: DirectMessageUser;
}

interface WrappedDirectMessages {
  data?: DirectMessage[] | { data?: DirectMessage[] };
}

@Injectable({
  providedIn: 'root'
})
export class DirectMessageService {
  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/direct-messages`;

  getMessages(filters?: { page?: number; limit?: number; offset?: number } & Record<string, PrimitiveParam | null | undefined>): Observable<DirectMessage[]> {
    let params = new HttpParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          params = params.set(key, String(value));
        }
      });
    }
    return new Observable<DirectMessage[]>((subscriber) => {
      this.http.get<unknown>(this.apiUrl, { params }).subscribe({
        next: (response) => {
          subscriber.next(this.extractMessages(response));
          subscriber.complete();
        },
        error: (error) => subscriber.error(error)
      });
    });
  }

  getConversation(userId: string, filters?: { page?: number; limit?: number; cursor?: string }): Observable<DirectMessage[]> {
    let params = new HttpParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          params = params.set(key, String(value));
        }
      });
    }

    return new Observable<DirectMessage[]>((subscriber) => {
      this.http.get<unknown>(`${this.apiUrl}/thread/${userId}`, { params }).subscribe({
        next: (response) => {
          subscriber.next(this.extractMessages(response));
          subscriber.complete();
        },
        error: (error) => subscriber.error(error)
      });
    });
  }

  sendMessage(message: Partial<DirectMessage>): Observable<DirectMessage> {
    return this.http.post<DirectMessage>(this.apiUrl, message);
  }

  markAsRead(id: string): Observable<DirectMessage> {
    return this.http.put<DirectMessage>(`${this.apiUrl}/${id}`, { is_read: true });
  }

  private extractMessages(response: unknown): DirectMessage[] {
    if (Array.isArray(response)) {
      return response as DirectMessage[];
    }

    const wrapped = response as WrappedDirectMessages;
    if (Array.isArray(wrapped?.data)) {
      return wrapped.data as DirectMessage[];
    }

    if (wrapped?.data && typeof wrapped.data === 'object' && Array.isArray((wrapped.data as { data?: DirectMessage[] }).data)) {
      return (wrapped.data as { data: DirectMessage[] }).data;
    }

    return [];
  }
}
