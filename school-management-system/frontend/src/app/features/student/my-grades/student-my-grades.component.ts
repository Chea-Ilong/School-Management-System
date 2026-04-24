import { Component, OnInit, inject } from '@angular/core';

import { AssignmentRow, GradeRow, StudentApiService } from '../services/student-api.service';

@Component({
  selector: 'app-student-my-grades',
  standalone: true,
  imports: [],
  template: `
    <h2 class="page-title">My Grades</h2>
    <p class="page-subtitle">Review marks and feedback published for your work.</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}
    @if (loading) {
<section class="app-card page-state">
      <p class="page-state-title">Loading grades</p>
      <p class="page-state-text">Checking assignments and recorded scores.</p>
    </section>
}

    @if (!loading && grades.length) {
<section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr class="text-left text-gray-500"><th>Assignment</th><th>Score</th><th>Feedback</th></tr></thead>
        <tbody>
          @for (g of grades; track g) {
<tr class="border-t"><td class="py-2">{{ assignmentTitle(g.assignment_id) }}</td><td>{{ g.score }}</td><td>{{ g.feedback || '-' }}</td></tr>
}
        </tbody>
      </table>
    </section>
}

    @if (!loading && !error && !grades.length) {
<section class="app-card page-state">
      <p class="page-state-title">No grades yet</p>
      <p class="page-state-text">Published grades and feedback will show up here.</p>
    </section>
}
  `
})
export class StudentMyGradesComponent implements OnInit {
  private readonly api = inject(StudentApiService);

  grades: GradeRow[] = [];
  assignments: AssignmentRow[] = [];
  error = '';
  loading = true;

  async ngOnInit(): Promise<void> {
    try {
      const me = await this.api.me();
      const studentId = me.profile?.id;
      if (!studentId) {
        this.error = 'Your student profile is not linked yet. Ask an administrator to finish your setup.';
        return;
      }

      const [grades, assignments] = await Promise.all([
        this.api.listGrades(studentId),
        this.api.listAssignments()
      ]);

      this.grades = grades;
      this.assignments = assignments;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load grades';
    } finally {
      this.loading = false;
    }
  }

  assignmentTitle(id: string): string {
    return this.assignments.find((x) => x.id === id)?.title || id;
  }
}
