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
    <h2 class="page-title">Child quizzes</h2>
    <p class="page-subtitle">View upcoming quizzes and attempts</p>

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
<section class="app-card app-table-wrap">
      <table class="app-table">
        <thead><tr><th>Title</th><th>Available from</th><th>Available until</th><th>Time limit</th></tr></thead>
        <tbody>
          @for (item of records; track item) {
<tr>
            <td class="font-medium">{{ item.title }}</td>
            <td>{{ item.available_from ? (item.available_from | date) : 'Open immediately' }}</td>
            <td>{{ item.due_date ? (item.due_date | date) : 'No deadline' }}</td>
            <td>{{ item.time_limit_minutes ? item.time_limit_minutes + ' min' : 'No limit' }}</td>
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
