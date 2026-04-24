
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-loading-skeleton',
  standalone: true,
  imports: [],
  template: `
    <div class="app-card" [class.mt-4]="withMargin">
      @for (row of rowsArray; track row) {
<div class="skeleton-line"></div>
}
    </div>
  `
})
export class LoadingSkeletonComponent {
  @Input() rows = 4;
  @Input() withMargin = true;

  get rowsArray(): number[] {
    return Array.from({ length: this.rows }, (_, index) => index);
  }
}
