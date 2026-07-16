import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { SessionService } from '../../services/session.service';
import { NotificationBellComponent } from '../../../shared/components/notification-bell/notification-bell.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, NotificationBellComponent],
  template: `
    <header class="topbar">
      <div class="topbar-inner">
        <div>
          <p class="topbar-kicker">Operations Hub</p>
          <h1 class="topbar-title">School Management System</h1>
        </div>

        <div class="topbar-actions flex flex-row items-center gap-4">
          <app-notification-bell></app-notification-bell>
          
          <div class="topbar-meta flex flex-col">
            <a routerLink="/profile" class="topbar-user hover:underline cursor-pointer text-brand-primary">{{ userName() }}</a>
            <p>{{ roleLabel() }}</p>
          </div>
          <button type="button" class="btn-secondary" (click)="logout()" [disabled]="loggingOut">
            {{ loggingOut ? 'Signing out...' : 'Sign out' }}
          </button>
        </div>
      </div>
    </header>
  `
})
export class NavbarComponent {
  private readonly session = inject(SessionService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  loggingOut = false;
  readonly userName = computed(() => this.session.state().appUser?.full_name || 'Signed in user');
  readonly roleLabel = computed(() => {
    const role = this.session.state().appUser?.role;
    if (!role) return 'Session active';
    return `${role.charAt(0).toUpperCase()}${role.slice(1)} workspace`;
  });

  async logout(): Promise<void> {
    this.loggingOut = true;
    try {
      await this.authService.logout();
      await this.router.navigateByUrl('/auth/login');
    } finally {
      this.loggingOut = false;
    }
  }
}
