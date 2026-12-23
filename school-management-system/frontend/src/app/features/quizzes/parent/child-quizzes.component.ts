import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChildPickerComponent } from '../../parents/components/child-picker.component';
import { ChildRecordsPage } from '../../parents/components/child-records-page';
import { QuizzesApi } from '../data/quizzes.api';
import { ChildQuiz } from '../data/quizzes.types';

@Component({
  selector: 'app-child-quizzes',
  standalone: true,
  imports: [CommonModule, ChildPickerComponent],
  template: `
    <h2 class="page-title">Child Quizzes</h2>
    <p class="page-subtitle mb-4">View upcoming quizzes and attempts.</p>

    <app-child-picker [students]="students" [selectedId]="selectedStudentId" (selectedIdChange)="selectStudent($event)" />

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
export class ChildQuizzesComponent extends ChildRecordsPage<ChildQuiz> {
  private readonly quizzesApi = inject(QuizzesApi);
  protected readonly loadErrorMessage = 'Failed to load quizzes';

  protected fetchRecords(studentId: string): Promise<ChildQuiz[]> {
    return this.quizzesApi.listForChild(studentId);
  }
}
