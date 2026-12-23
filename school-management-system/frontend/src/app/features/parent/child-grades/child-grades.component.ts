import { Component, OnInit, inject } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { GradesApi } from '../../grades/data/grades.api';
import { ChildGrade } from '../../grades/data/grades.types';
import { ParentsApi } from '../../parents/data/parents.api';
import { ParentLinkedStudentRow } from '../../parents/data/parents.types';

@Component({
  selector: 'app-child-grades',
  standalone: true,
  imports: [FormsModule],
  template: `
    <h2 class="page-title">Child Grades</h2>
    <p class="page-subtitle mb-4">View your child's assignment scores.</p>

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
<section class="app-card app-table-wrap">
      <table class="app-table">
        <thead><tr class="text-left text-gray-500 text-sm"><th>Assignment</th><th>Score</th><th>Feedback</th></tr></thead>
        <tbody>
          @for (item of records; track item) {
<tr class="border-t">
            <td class="py-2">{{ item.assignments?.title || 'Unknown' }}</td>
            <td class="font-bold text-brand-primary">{{ item.score }}%</td>
            <td class="text-sm">{{ item.feedback || '-' }}</td>
          </tr>
}
        </tbody>
      </table>
    </section>
}

    @if (!loading && selectedStudentId && !records.length) {
<section class="app-card page-state">
      <p class="page-state-title">No grades yet</p>
    </section>
}
  `
})
export class ChildGradesComponent implements OnInit {
  private readonly parentsApi = inject(ParentsApi);
  private readonly gradesApi = inject(GradesApi);
  students: ParentLinkedStudentRow[] = [];
  selectedStudentId = '';
  records: ChildGrade[] = [];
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
      this.records = await this.gradesApi.listForChild(this.selectedStudentId);
    } catch (e: unknown) {
      this.error = e instanceof Error ? e.message : 'Failed to load grades';
    } finally {
      this.loading = false;
    }
  }
}
