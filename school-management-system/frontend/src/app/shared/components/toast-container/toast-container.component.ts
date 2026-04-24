
import { Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [],
  template: `
    <div class="toast-stack">
      @for (toast of toastService.toasts(); track toast) {
<div class="toast" [class.toast-success]="toast.type === 'success'" [class.toast-error]="toast.type === 'error'">
        <span>{{ toast.text }}</span>
        <button type="button" class="toast-close" (click)="toastService.dismiss(toast.id)">×</button>
      </div>
}
    </div>
  `
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
