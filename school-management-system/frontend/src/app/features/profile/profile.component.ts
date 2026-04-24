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
  template: `
    <h2 class="page-title">Profile & Settings</h2>
    <p class="page-subtitle mb-6">Manage your account information.</p>

    <div class="app-card max-w-lg">
      <form (ngSubmit)="saveProfile()">
        @if (error) {
<p class="page-error mb-4">{{ error }}</p>
}
        @if (success) {
<p class="text-green-600 font-medium mb-4">{{ success }}</p>
}

        <div class="mb-4">
          <label class="block text-sm font-medium mb-1 text-gray-700">Role</label>
          <input type="text" class="app-input w-full bg-gray-100 cursor-not-allowed uppercase" [value]="role" disabled />
        </div>

        <div class="mb-4">
          <label class="block text-sm font-medium mb-1 text-gray-700">Email Address</label>
          <input type="email" class="app-input w-full bg-gray-100 cursor-not-allowed" [value]="email" disabled />
        </div>

        <div class="mb-6">
          <label class="block text-sm font-medium mb-1 text-gray-700">Full Name</label>
          <input type="text" class="app-input w-full" [(ngModel)]="fullName" name="fullName" required />
        </div>

        <div class="flex justify-end gap-3 mt-6">
          <button type="button" class="app-btn app-btn-secondary" (click)="resetForm()">Cancel</button>
          <button type="submit" class="app-btn app-btn-primary" [disabled]="saving">
            {{ saving ? 'Saving...' : 'Save Changes' }}
          </button>
        </div>
      </form>
    </div>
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
