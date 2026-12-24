import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { SessionService } from '../services/session.service';

@Component({
  selector: 'app-role-home-redirect',
  standalone: true,
  template: `
    <section class="app-card page-state">
      <p class="page-state-title">Opening your workspace</p>
      <p class="page-state-text">Redirecting to the right dashboard.</p>
    </section>
  `
})
export class RoleHomeRedirectComponent {
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  constructor() {
    const role = this.session.role;
    const target = role === 'admin' ? '/admin' : role === 'teacher' ? '/teacher' : role === 'student' ? '/student' : role === 'parent' ? '/parent' : '/auth/login';
    queueMicrotask(() => {
      void this.router.navigateByUrl(target);
    });
  }
}
