import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ParentApiService, ParentStudentQuiz, ParentStudentRow } from '../services/parent-api.service';

@Component({
  selector: 'app-child-quizzes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h2 class="page-title">Child Quizzes</h2>
    <p class="page-subtitle mb-4">View upcoming quizzes and attempts.</p>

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
        <thead><tr class="text-left text-gray-500 text-sm"><th>Title</th><th>Available From</th><th>Available Until</th><th>Time Limit</th></tr></thead>
        <tbody>
          @for (item of records; track item) {
<tr class="border-t">
            <td class="py-2 font-medium">{{ item.title }}</td>
            <td class="text-sm">{{ item.available_from ? (item.available_from | date) : 'Open immediately' }}</td>
            <td class="text-sm">{{ item.available_until ? (item.available_until | date) : 'No deadline' }}</td>
            <td class="text-sm">{{ item.time_limit_minutes ? item.time_limit_minutes + ' min' : 'No limit' }}</td>
          </tr>
}
        </tbody>
      </table>
    </section>
}

    @if (!loading && selectedStudentId && !records.length) {
<section class="app-card page-state">
      <p class="page-state-title">No quizzes found</p>
    </section>
}
  `
})
export class ChildQuizzesComponent implements OnInit {
  private readonly api = inject(ParentApiService);
  students: ParentStudentRow[] = [];
  selectedStudentId = '';
  records: ParentStudentQuiz[] = [];
  loading = false;
  error = '';

  async ngOnInit(): Promise<void> {
    try {
      this.students = await this.api.getMyStudents();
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
      this.records = await this.api.getStudentQuizzes(this.selectedStudentId);
    } catch (e: unknown) {
      this.error = e instanceof Error ? e.message : 'Failed to load quizzes';
    } finally {
      this.loading = false;
    }
  }
}
