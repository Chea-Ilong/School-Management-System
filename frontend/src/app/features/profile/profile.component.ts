import { Component, OnInit, inject } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { SessionService } from '../../core/services/session.service';

interface ProfileUpdateData {
  full_name: string;
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [FormsModule],
  template: `    <h2 class="page-title">Profile & settings</h2>
    <p class="page-subtitle">Your name is shown to other people in the school</p>

    <form (ngSubmit)="saveProfile()" class="app-card mt-4 grid max-w-lg gap-4">
      @if (error) {
        <p class="page-error" role="alert">{{ error }}</p>
      }
      @if (success) {
        <p class="page-success" role="status">{{ success }}</p>
      }
      <label class="field">
        <span>Full name</span>
        <input type="text" class="app-input" [(ngModel)]="fullName" name="fullName" autocomplete="name" required />
      </label>
      <label class="field">
        <span>Email</span>
        <input type="email" class="app-input" [value]="email" disabled />
      </label>
      <label class="field">
        <span>Role</span>
        <input type="text" class="app-input capitalize" [value]="role" disabled />
      </label>
      <p class="muted-text">Your email and role can't be changed here</p>
      <div class="flex justify-end gap-2">
        <button type="button" class="btn-secondary" (click)="resetForm()">Cancel</button>
        <button type="submit" class="btn-primary" [disabled]="saving">{{ saving ? 'Saving' : 'Save changes' }}</button>
      </div>
    </form>
  `
})
export class ProfileComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly session = inject(SessionService);

  role = '';
  email = '';
  fullName = '';
  
  error = '';
  success = '';
  saving = false;

  async ngOnInit(): Promise<void> {
    this.resetForm();
  }

  resetForm() {
    const user = this.session.state().appUser;
    if (user) {
      this.role = user.role;
      this.email = user.email;
      this.fullName = user.full_name || '';
    }
  }

  async saveProfile(): Promise<void> {
    if (!this.fullName.trim()) {
      this.error = 'Full name is required';
      return;
    }

    try {
      this.saving = true;
      this.error = '';
      this.success = '';

      const res = await firstValueFrom(this.api.put<{ success: boolean; data: ProfileUpdateData; message?: string }>('/auth/profile', {
        full_name: this.fullName
      }));

      if (res.success && res.data) {
        this.success = 'Profile updated successfully';
        
        // Update session state
        const currentState = this.session.state();
        if (currentState.appUser) {
          this.session.setSession({
            ...currentState,
            appUser: {
              ...currentState.appUser,
              full_name: res.data.full_name
            }
          });
        }
      } else {
        throw new Error(res.message || 'Failed to update profile');
      }
    } catch (e: unknown) {
      this.error = e instanceof Error ? e.message : 'An error occurred while saving';
    } finally {
      this.saving = false;
    }
  }
}
