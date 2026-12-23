import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AssignmentsApi } from '../data/assignments.api';
import { ChildAssignment } from '../data/assignments.types';
import { ChildPickerComponent } from '../../parents/components/child-picker.component';
import { ChildRecordsPage } from '../../parents/components/child-records-page';

@Component({
  selector: 'app-child-assignments',
  standalone: true,
  imports: [CommonModule, ChildPickerComponent],
  template: `
    <h2 class="page-title">Child assignments</h2>
    <p class="page-subtitle">View upcoming and past assignments</p>

    <app-child-picker [students]="students" [selectedId]="selectedStudentId" (selectedIdChange)="selectStudent($event)" />

    @if (error) {
<p class="page-error">{{ error }}</p>
}

    @if (loading) {
<section class="app-card page-state">
      <p class="page-state-text">Loading</p>
    </section>
}

    @if (!loading && records.length) {
<section class="grid gap-4 md:grid-cols-2">
      @for (item of records; track item) {
<div class="app-card flex flex-col justify-between">
        <div>
           <div class="flex justify-between items-start mb-2">
             <h3 class="section-title">{{ item.title }}</h3>
           </div>
           <p class="line-clamp-2 text-soft">{{ item.description || 'No description' }}</p>
        </div>
        <div class="mt-4 border-t pt-3 text-mute">
          Due: <span class="font-medium text-ink">{{ item.due_date ? (item.due_date | date) : 'No due date' }}</span>
        </div>
      </div>
}
    </section>
}

    @if (!loading && selectedStudentId && !records.length) {
<section class="app-card page-state">
      <p class="page-state-title">No assignments found</p>
    </section>
}
  `
})
export class ChildAssignmentsComponent extends ChildRecordsPage<ChildAssignment> {
  private readonly assignmentsApi = inject(AssignmentsApi);
  protected readonly loadErrorMessage = 'Failed to load assignments';

  protected fetchRecords(studentId: string): Promise<ChildAssignment[]> {
    return this.assignmentsApi.listForChild(studentId);
  }
}
