import { Component, inject, OnInit, OnDestroy, HostListener, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { HttpClientModule } from '@angular/common/http';
import { NotificationService } from '../../../core/services/notification.service';
import { Notification } from '../../../core/models/notification.model';

@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [CommonModule, RouterModule, HttpClientModule],
  templateUrl: './notification-bell.component.html',
  styles: [`
    .overflow-y-auto::-webkit-scrollbar {
      width: 4px;
    }
    .overflow-y-auto::-webkit-scrollbar-thumb {
      background-color: rgba(156, 163, 175, 0.5);
      border-radius: 4px;
    }
  `]
})
export class NotificationBellComponent implements OnInit, OnDestroy {
  notificationService = inject(NotificationService);
  private eRef = inject(ElementRef);
  
  notifications: Notification[] = [];
  unreadCount = 0;
  isDropdownOpen = false;
  
  private intervalId: ReturnType<typeof setInterval> | null = null;

  ngOnInit() {
    this.refreshNotifications();
    
    // Subscribe to updates from service
    this.notificationService.notifications$.subscribe(notifications => {
      this.notifications = notifications;
    });
    
    this.notificationService.unreadCount$.subscribe(count => {
      this.unreadCount = count;
    });

    // Refresh every 5 minutes
    this.intervalId = setInterval(() => {
      this.refreshNotifications();
    }, 5 * 60 * 1000);
  }

  ngOnDestroy() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }

  private refreshNotifications() {
    this.notificationService.getNotifications().subscribe();
  }

  toggleDropdown() {
    this.isDropdownOpen = !this.isDropdownOpen;
  }
  
  closeDropdown() {
    this.isDropdownOpen = false;
  }

  @HostListener('document:click', ['$event'])
  clickout(event: Event) {
    if (!this.eRef.nativeElement.contains(event.target)) {
      this.closeDropdown();
    }
  }

  markAsRead(id: string) {
    const notification = this.notifications.find(n => n.id === id);
    if (notification && !(notification.is_read || notification.read_at)) {
      this.notificationService.markAsRead(id).subscribe();
    }
  }

  markAllAsRead() {
    this.notificationService.markAllAsRead().subscribe();
  }

  formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 60) return `${diffMins} min ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString();
  }
}
