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
        <div>
          <h1 class="auth-title">Classes, attendance and grades in one register</h1>
          <p class="auth-subtitle">For the administrators, teachers, students and parents of your school</p>
        </div>
        <div class="auth-week" aria-hidden="true">
          <span></span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span>
          <span>08:30</span><div>Maths</div><div>English</div><div>Maths</div><div>Biology</div><div>History</div>
          <span>09:30</span><div>Physics</div><div>Maths</div><div class="auth-week-now">English</div><div>Art</div><div>Maths</div>
          <span>10:45</span><div>English</div><div>History</div><div>Physics</div><div>Maths</div><div class="auth-week-free"></div>
          <span>11:45</span><div>Art</div><div class="auth-week-free"></div><div>Biology</div><div>English</div><div>Physics</div>
        </div>
      </section>

      <section class="auth-panel">
        <form [formGroup]="form" (ngSubmit)="submit()" class="auth-card">
          <div>
            <h2 class="page-title">Sign in</h2>
            <p class="muted-text">Use your school account</p>
          </div>

          <label class="field">
            <span>Email</span>
            <input type="email" formControlName="email" autocomplete="username" class="app-input" />
          </label>

          <label class="field">
            <span>Password</span>
            <input type="password" formControlName="password" autocomplete="current-password" class="app-input" />
          </label>

          @if (error) {
            <p class="page-error" role="alert">{{ error }}</p>
          }

          <button type="submit" class="btn-primary w-full" [disabled]="form.invalid || loading">
            {{ loading ? 'Signing in' : 'Sign in' }}
          </button>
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
      // Every role's home is its own path; the role guard rejects any other.
      await this.router.navigateByUrl(`/${this.sessionService.role}`);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Login failed';
    } finally {
      this.loading = false;
    }
  }
}
