
import { Component, Input, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SessionService } from '../../services/session.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { AppRole, SIDEBAR_GROUPS } from './sidebar.config';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [IconComponent, RouterLink, RouterLinkActive],
  template: `
    <aside class="layout-sidebar" [class.layout-sidebar-open]="open">
      <h1 class="sidebar-brand">School Management System</h1>
      @for (group of groups(); track group.title) {
        <section class="sidebar-group">
          <h2 class="sidebar-heading">{{ group.title }}</h2>
          <nav class="sidebar-nav" [attr.aria-label]="group.title">
            @for (link of group.links; track link.path) {
              <a
                [routerLink]="link.path"
                routerLinkActive="nav-link-active"
                ariaCurrentWhenActive="page"
                [routerLinkActiveOptions]="{ exact: !!link.exact }"
                class="nav-link"
              >
                <app-icon [name]="link.icon"></app-icon>
                {{ link.label }}
              </a>
            }
          </nav>
        </section>
      }
    </aside>
  `
})
export class SidebarComponent {
  @Input() open = false;

  private readonly session = inject(SessionService);

  readonly groups = computed(() => {
    const role = this.session.role as AppRole | null;
    if (!role || !(role in SIDEBAR_GROUPS)) return [];
    return SIDEBAR_GROUPS[role];
  });
}
