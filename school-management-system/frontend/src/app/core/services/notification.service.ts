import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, map, tap } from 'rxjs';
import { Notification } from '../models/notification.model';
import { environment } from '../../../environments/environment';

interface NotificationListEnvelope {
  data?: Notification[] | { data?: Notification[] };
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/notifications`;
  
  private notificationsSubject = new BehaviorSubject<Notification[]>([]);
  public notifications$ = this.notificationsSubject.asObservable();
  
  private unreadCountSubject = new BehaviorSubject<number>(0);
  public unreadCount$ = this.unreadCountSubject.asObservable();

  getNotifications(page = 1, limit = 20): Observable<Notification[]> {
    return this.http.get<NotificationListEnvelope>(`${this.apiUrl}?page=${page}&limit=${limit}&sortBy=created_at&sortOrder=desc`).pipe(
      tap(response => {
        const notifications = this.extractNotifications(response);
        this.notificationsSubject.next(notifications);
        this.updateUnreadCount(notifications);
      }),
      map((response) => this.extractNotifications(response))
    );
  }

  markAsRead(id: string): Observable<unknown> {
    return this.http.put<unknown>(`${this.apiUrl}/${id}`, { is_read: true }).pipe(
      tap(() => {
        const currentNotifications = this.notificationsSubject.value;
        const updatedNotifications = currentNotifications.map(notification => 
          notification.id === id ? { ...notification, is_read: true, read_at: new Date().toISOString() } : notification
        );
        this.notificationsSubject.next(updatedNotifications);
        this.updateUnreadCount(updatedNotifications);
      })
    );
  }

  markAllAsRead(): Observable<unknown> {
    return this.http.put<unknown>(`${this.apiUrl}/read-all`, {}).pipe(
      tap(() => {
        const currentNotifications = this.notificationsSubject.value;
        const updatedNotifications = currentNotifications.map(notification => 
          ({ ...notification, is_read: true, read_at: new Date().toISOString() })
        );
        this.notificationsSubject.next(updatedNotifications);
        this.updateUnreadCount(updatedNotifications);
      })
    );
  }

  private updateUnreadCount(notifications: Notification[]) {
    const unreadCount = notifications.filter(n => !(n.is_read || !!n.read_at)).length;
    this.unreadCountSubject.next(unreadCount);
  }

  private extractNotifications(response: NotificationListEnvelope): Notification[] {
    const data = response.data;
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object' && Array.isArray(data.data)) return data.data;
    return [];
  }
}
