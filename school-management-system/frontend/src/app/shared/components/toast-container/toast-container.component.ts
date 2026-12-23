
import { Component, inject } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="toast-stack" role="status">
      @for (toast of toastService.toasts(); track toast) {
<div class="toast" [class.toast-success]="toast.type === 'success'" [class.toast-error]="toast.type === 'error'">
        <span>{{ toast.text }}</span>
        <button type="button" class="toast-close" aria-label="Dismiss" (click)="toastService.dismiss(toast.id)"><app-icon name="x"></app-icon></button>
      </div>
}
    </div>
  `
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
