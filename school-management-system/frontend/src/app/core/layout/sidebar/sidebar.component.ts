
import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SessionService } from '../../services/session.service';
import { AppRole, SIDEBAR_GROUPS } from './sidebar.config';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <aside class="layout-sidebar">
      @for (group of groups(); track group.title) {
        <section class="sidebar-group">
          <h2 class="sidebar-heading">{{ group.title }}</h2>
          <nav class="sidebar-nav">
            @for (link of group.links; track link.path) {
              <a
                [routerLink]="link.path"
                routerLinkActive="nav-link-active"
                [routerLinkActiveOptions]="{ exact: !!link.exact }"
                class="nav-link"
              >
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
  private readonly session = inject(SessionService);

  readonly groups = computed(() => {
    const role = this.session.role as AppRole | null;
    if (!role || !(role in SIDEBAR_GROUPS)) return [];
    return SIDEBAR_GROUPS[role];
  });
}
