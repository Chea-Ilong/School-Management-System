import { Component, EventEmitter, Output, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { SessionService } from '../../services/session.service';
import { ThemeService } from '../../services/theme.service';
import { BreadcrumbsComponent } from '../../../shared/components/breadcrumbs/breadcrumbs.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { NotificationBellComponent } from '../../../shared/components/notification-bell/notification-bell.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, BreadcrumbsComponent, IconComponent, NotificationBellComponent],
  template: `
    <header class="topbar">
      <button type="button" class="icon-button menu-button" aria-label="Open menu" (click)="openMenu.emit()">
        <app-icon name="menu"></app-icon>
      </button>
      <app-breadcrumbs class="min-w-0"></app-breadcrumbs>

      <div class="topbar-actions">
        <button
          type="button"
          class="icon-button"
          [attr.aria-label]="theme.mode() === 'dark' ? 'Use light theme' : 'Use dark theme'"
          (click)="theme.toggle()"
        >
          <app-icon [name]="theme.mode() === 'dark' ? 'sun' : 'moon'"></app-icon>
        </button>
        <app-notification-bell></app-notification-bell>
        <a routerLink="/profile" class="topbar-user">
          <strong>{{ userName() }}</strong>
          <span>{{ roleLabel() }}</span>
        </a>
        <button type="button" class="btn-secondary" aria-label="Sign out" (click)="logout()" [disabled]="loggingOut">
          <app-icon name="log-out"></app-icon>
          <span>{{ loggingOut ? 'Signing out' : 'Sign out' }}</span>
        </button>
      </div>
    </header>
  `
})
export class NavbarComponent {
  private readonly session = inject(SessionService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  readonly theme = inject(ThemeService);

  @Output() openMenu = new EventEmitter<void>();

  loggingOut = false;
  readonly userName = computed(() => this.session.state().appUser?.full_name || 'Signed in user');
  readonly roleLabel = computed(() => {
    const role = this.session.state().appUser?.role;
    return role ? `${role.charAt(0).toUpperCase()}${role.slice(1)}` : '';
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
