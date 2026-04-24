import { Component, inject } from '@angular/core';

import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { SessionService } from '../../../../core/services/session.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="auth-shell">
      <section class="auth-brand">
        <p class="auth-kicker">Digital Campus Platform</p>
        <h1 class="auth-title">One place to run school operations with confidence.</h1>
        <p class="auth-subtitle">
          Manage enrollments, teaching workflows, attendance, assignments, grading, and student updates from a single connected workspace.
        </p>
      </section>

      <section class="auth-panel">
        <form [formGroup]="form" (ngSubmit)="submit()" class="app-card auth-card">
          <h2 class="page-title">Welcome back</h2>
          <p class="muted-text">Sign in with your school account.</p>

          <label class="mt-5 block text-sm font-semibold text-slate-700">Email</label>
          <input type="email" formControlName="email" class="app-input mt-2" />

          <label class="mt-4 block text-sm font-semibold text-slate-700">Password</label>
          <input type="password" formControlName="password" class="app-input mt-2" />

          <button type="submit" class="btn-primary mt-6 w-full" [disabled]="form.invalid || loading">
            {{ loading ? 'Signing in...' : 'Sign in' }}
          </button>

          @if (error) {
<p class="page-error mt-3 mb-0">{{ error }}</p>
}
        </form>
      </section>
    </div>
  `
})
export class LoginPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly sessionService = inject(SessionService);
  private readonly router = inject(Router);

  loading = false;
  error = '';

  readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  async submit(): Promise<void> {
    if (this.form.invalid) return;

    this.loading = true;
    this.error = '';

    try {
      await this.authService.login(this.form.getRawValue() as { email: string; password: string });
      const role = this.sessionService.role;
      const path = role === 'admin' ? '/admin' : role === 'teacher' ? '/teacher' : '/student';
      await this.router.navigateByUrl(path);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Login failed';
    } finally {
      this.loading = false;
    }
  }
}
