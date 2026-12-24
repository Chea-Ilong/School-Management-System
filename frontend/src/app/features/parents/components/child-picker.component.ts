import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ParentLinkedStudentRow } from '../data/parents.types';

@Component({
  selector: 'app-child-picker',
  standalone: true,
  imports: [FormsModule],
  host: { class: 'block' },
  template: `    <label class="field mb-4 mt-4 max-w-xs">
      <span>Child</span>
      <select class="app-input" [ngModel]="selectedId" (ngModelChange)="selectedIdChange.emit($event)">
        <option value="" disabled>Choose a child</option>
        @for (s of students; track s) {
          <option [value]="s.id">{{ s.users?.full_name || 'Student' }}</option>
        }
      </select>
    </label>
  `
})
export class ChildPickerComponent {
  @Input() students: ParentLinkedStudentRow[] = [];
  @Input() selectedId = '';
  @Output() selectedIdChange = new EventEmitter<string>();
}
