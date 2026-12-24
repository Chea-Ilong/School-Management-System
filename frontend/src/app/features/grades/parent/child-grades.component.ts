import { Component, inject } from '@angular/core';

import { GradesApi } from '../data/grades.api';
import { ChildGrade } from '../data/grades.types';
import { ChildPickerComponent } from '../../parents/components/child-picker.component';
import { ChildRecordsPage } from '../../parents/components/child-records-page';

@Component({
  selector: 'app-child-grades',
  standalone: true,
  imports: [ChildPickerComponent],
  template: `
    <h2 class="page-title">Child grades</h2>
    <p class="page-subtitle">View your child's assignment scores</p>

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
        <thead><tr><th>Assignment</th><th>Score</th><th>Feedback</th></tr></thead>
        <tbody>
          @for (item of records; track item) {
<tr>
            <td>{{ item.assignments?.title || 'Unknown' }}</td>
            <td class="font-semibold">{{ item.score }}%</td>
            <td>{{ item.feedback || '-' }}</td>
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
export class ChildGradesComponent extends ChildRecordsPage<ChildGrade> {
  private readonly gradesApi = inject(GradesApi);
  protected readonly loadErrorMessage = 'Failed to load grades';

  protected fetchRecords(studentId: string): Promise<ChildGrade[]> {
    return this.gradesApi.listForChild(studentId);
  }
}
