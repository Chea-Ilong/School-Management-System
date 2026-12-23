import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ParentLinkedStudentRow } from '../data/parents.types';

@Component({
  selector: 'app-child-picker',
  standalone: true,
  imports: [FormsModule],
  host: { class: 'block' },
  template: `
    <div class="mb-6 bg-brand-surface p-4 rounded border flex items-center gap-4">
      <label class="font-bold text-gray-700">Student:</label>
      <select class="app-input flex-1 max-w-xs" [ngModel]="selectedId" (ngModelChange)="selectedIdChange.emit($event)">
        <option value="" disabled>-- Select a Child --</option>
        @for (s of students; track s) {
<option [value]="s.id">{{ s.users?.full_name || 'Student' }}</option>
}
      </select>
    </div>
  `
})
export class ChildPickerComponent {
  @Input() students: ParentLinkedStudentRow[] = [];
  @Input() selectedId = '';
  @Output() selectedIdChange = new EventEmitter<string>();
}
