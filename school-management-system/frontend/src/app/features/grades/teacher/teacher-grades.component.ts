import { Component, OnInit, inject } from '@angular/core';

import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CurrentUserApi } from '../../../core/services/current-user.api';
import { AssignmentsApi } from '../../assignments/data/assignments.api';
import { AssignmentRow } from '../../assignments/data/assignments.types';
import { GradesApi } from '../data/grades.api';
import { GradeRow } from '../data/grades.types';
import { StudentsApi } from '../../students/data/students.api';
import { StudentSummaryRow } from '../../students/data/students.types';

@Component({
  selector: 'app-teacher-grades',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <h2 class="page-title">Grades</h2>
    <p class="page-subtitle">Record scores and feedback for assignments in your classes</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}
    @if (loading && !grades.length) {
<section class="app-card page-state">
      <p class="page-state-title">Loading grading workspace</p>
      <p class="page-state-text">Checking your assignments, students, and saved grades</p>
    </section>
}

    <form [formGroup]="form" (ngSubmit)="submit()" class="app-card mt-4 grid gap-4 md:grid-cols-5">
      <label class="field">
        <span>Assignment</span>
        <select formControlName="assignment_id" class="app-input"><option value="">Choose an assignment</option>@for (a of assignments; track a) {
<option [value]="a.id">{{ a.title }}</option>
}</select>
      </label>
      <label class="field">
        <span>Student</span>
        <select formControlName="student_id" class="app-input"><option value="">Choose a student</option>@for (s of students; track s) {
<option [value]="s.id">{{ s.student_code }}</option>
}</select>
      </label>
      <label class="field">
        <span>Score</span>
        <input type="number" step="0.01" formControlName="score" class="app-input" />
      </label>
      <label class="field">
        <span>Feedback</span>
        <input formControlName="feedback" class="app-input" />
      </label>
      <button class="btn-primary" [disabled]="form.invalid || loading">Save</button>
    </form>

    @if (grades.length) {
<section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr><th>Assignment</th><th>Student</th><th>Score</th><th>Feedback</th></tr></thead>
        <tbody>
          @for (g of grades; track g) {
<tr><td>{{ assignmentTitle(g.assignment_id) }}</td><td>{{ studentCode(g.student_id) }}</td><td>{{ g.score }}</td><td>{{ g.feedback || '-' }}</td></tr>
}
        </tbody>
      </table>
    </section>
}

    @if (!loading && !error && !grades.length) {
<section class="app-card page-state">
      <p class="page-state-title">No grades saved yet</p>
      <p class="page-state-text">Once you save grades, they will appear here with their feedback</p>
    </section>
}
  `
})
export class TeacherGradesComponent implements OnInit {
  private readonly currentUserApi = inject(CurrentUserApi);
  private readonly assignmentsApi = inject(AssignmentsApi);
  private readonly studentsApi = inject(StudentsApi);
  private readonly gradesApi = inject(GradesApi);
  private readonly fb = inject(FormBuilder);

  teacherId = '';
  assignments: AssignmentRow[] = [];
  students: StudentSummaryRow[] = [];
  grades: GradeRow[] = [];
  error = '';
  loading = false;

  readonly form = this.fb.group({
    assignment_id: ['', [Validators.required]],
    student_id: ['', [Validators.required]],
    score: ['', [Validators.required]],
    feedback: ['']
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    try {
      this.error = '';
      const me = await this.currentUserApi.me();
      this.teacherId = me.profile?.id || '';
      if (!this.teacherId) {
        this.error = 'Your teacher profile is not linked yet. Ask an administrator to finish your setup.';
        return;
      }

      const [assignments, students, grades] = await Promise.all([
        this.assignmentsApi.listByTeacher(this.teacherId),
        this.studentsApi.listSummaries(),
        this.gradesApi.listByTeacher(this.teacherId)
      ]);

      this.assignments = assignments;
      this.students = students;
      this.grades = grades;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load grades';
    } finally {
      this.loading = false;
    }
  }

  async submit(): Promise<void> {
    if (this.form.invalid || !this.teacherId) return;

    try {
      this.loading = true;
      const payload = this.form.getRawValue();
      await this.gradesApi.create({
        assignment_id: payload.assignment_id as string,
        student_id: payload.student_id as string,
        score: Number(payload.score),
        feedback: (payload.feedback || null) as string | null,
        graded_by: this.teacherId
      });
      this.form.reset();
      await this.load();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to save grade';
    } finally {
      this.loading = false;
    }
  }

  assignmentTitle(id: string): string {
    return this.assignments.find((x) => x.id === id)?.title || id;
  }

  studentCode(id: string): string {
    return this.students.find((x) => x.id === id)?.student_code || id;
  }
}
