import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { NavbarComponent } from '../navbar/navbar.component';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { ToastContainerComponent } from '../../../shared/components/toast-container/toast-container.component';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, SidebarComponent, ToastContainerComponent],
  host: { '(document:keydown.escape)': 'menuOpen = false' },
  template: `
    <div class="layout-shell">
      <app-sidebar [open]="menuOpen"></app-sidebar>
      @if (menuOpen) {
        <button type="button" class="layout-backdrop" aria-label="Close menu" (click)="menuOpen = false"></button>
      }
      <div class="min-w-0">
        <app-navbar (openMenu)="menuOpen = true"></app-navbar>
        <main class="layout-main">
          <router-outlet></router-outlet>
        </main>
      </div>
      <app-toast-container></app-toast-container>
    </div>
  `
})
export class MainLayoutComponent {
  // Only matters on small screens, where the sidebar is a drawer.
  menuOpen = false;

  constructor() {
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(() => (this.menuOpen = false));
  }
}
