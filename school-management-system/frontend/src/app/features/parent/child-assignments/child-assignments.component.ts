import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AssignmentsApi } from '../../assignments/data/assignments.api';
import { ChildAssignment } from '../../assignments/data/assignments.types';
import { ParentsApi } from '../../parents/data/parents.api';
import { ParentLinkedStudentRow } from '../../parents/data/parents.types';

@Component({
  selector: 'app-child-assignments',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h2 class="page-title">Child Assignments</h2>
    <p class="page-subtitle mb-4">View upcoming and past assignments.</p>

    <div class="mb-6 bg-brand-surface p-4 rounded border flex items-center gap-4">
      <label class="font-bold text-gray-700">Student:</label>
      <select class="app-input flex-1 max-w-xs" [(ngModel)]="selectedStudentId" (change)="loadData()">
        <option value="" disabled>-- Select a Child --</option>
        @for (s of students; track s) {
<option [value]="s.id">{{ s.users?.full_name || 'Student' }}</option>
}
      </select>
    </div>

    @if (error) {
<p class="page-error">{{ error }}</p>
}

    @if (loading) {
<section class="app-card page-state">
      <p class="page-state-text">Loading...</p>
    </section>
}

    @if (!loading && records.length) {
<section class="grid gap-4 md:grid-cols-2">
      @for (item of records; track item) {
<div class="app-card flex flex-col justify-between">
        <div>
           <div class="flex justify-between items-start mb-2">
             <h3 class="font-bold text-lg leading-tight">{{ item.title }}</h3>
           </div>
           <p class="text-sm text-gray-600 mb-4 line-clamp-2">{{ item.description || 'No description' }}</p>
        </div>
        <div class="pt-3 border-t text-sm text-gray-500">
          Due: <span class="font-medium text-gray-800">{{ item.due_date ? (item.due_date | date) : 'No due date' }}</span>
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
export class ChildAssignmentsComponent implements OnInit {
  private readonly parentsApi = inject(ParentsApi);
  private readonly assignmentsApi = inject(AssignmentsApi);
  students: ParentLinkedStudentRow[] = [];
  selectedStudentId = '';
  records: ChildAssignment[] = [];
  loading = false;
  error = '';

  async ngOnInit(): Promise<void> {
    try {
      this.students = await this.parentsApi.listMyChildren();
      if (this.students.length > 0) {
        this.selectedStudentId = this.students[0].id;
        await this.loadData();
      }
    } catch (e: unknown) {
      this.error = e instanceof Error ? e.message : 'Failed to load students';
    }
  }

  async loadData() {
    if (!this.selectedStudentId) return;
    try {
      this.loading = true;
      this.error = '';
      this.records = await this.assignmentsApi.listForChild(this.selectedStudentId);
    } catch (e: unknown) {
      this.error = e instanceof Error ? e.message : 'Failed to load assignments';
    } finally {
      this.loading = false;
    }
  }
}
