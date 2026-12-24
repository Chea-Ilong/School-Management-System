import { DatePipe } from '@angular/common';

import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CurrentUserApi } from '../../../core/services/current-user.api';
import { AssignmentsApi } from '../data/assignments.api';
import { AssignmentRow, SubmissionRow } from '../data/assignments.types';
import { ClassSubjectsApi } from '../../class-subjects/data/class-subjects.api';
import { ClassSubjectRow } from '../../class-subjects/data/class-subjects.types';
import { ClassesApi } from '../../classes/data/classes.api';
import { ClassRow } from '../../classes/data/classes.types';
import { StudentsApi } from '../../students/data/students.api';
import { StudentSummaryRow } from '../../students/data/students.types';
import { SubjectsApi } from '../../subjects/data/subjects.api';
import { SubjectRow } from '../../subjects/data/subjects.types';

@Component({
  selector: 'app-teacher-assignments',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule],
  template: `
    <h2 class="page-title">Assignments</h2>
    <p class="page-subtitle">Create assignments and review student submissions from your classes</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}
    @if (success) {
<p class="page-success">{{ success }}</p>
}
    @if (loading && !assignments.length) {
<section class="app-card page-state">
      <p class="page-state-title">Loading assignments workspace</p>
      <p class="page-state-text">Checking your class subjects, assignments, and submission activity</p>
    </section>
}

    <form [formGroup]="form" (ngSubmit)="submit()" class="app-card mt-4 grid gap-4 md:grid-cols-5">
      <label class="field">
        <span>Class and subject</span>
        <select formControlName="class_subject_id" class="app-input">
          <option value="">Choose a class and subject</option>
          @for (cs of classSubjects; track cs) {
<option [value]="cs.id">{{ className(cs.class_id) }} - {{ subjectName(cs.subject_id) }}</option>
}
        </select>
      </label>
      <label class="field">
        <span>Title</span>
        <input formControlName="title" class="app-input" />
      </label>
      <label class="field">
        <span>Description</span>
        <input formControlName="description" class="app-input" />
      </label>
      <label class="field">
        <span>Due</span>
        <input type="datetime-local" formControlName="due_date" class="app-input" />
      </label>
      <button class="btn-primary" [disabled]="form.invalid || loading">Create</button>
    </form>

    @if (assignments.length) {
<section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr><th>Title</th><th>Class</th><th>Subject</th><th>Due</th></tr></thead>
        <tbody>
          @for (assignment of assignments; track assignment) {
<tr>
            <td>{{ assignment.title }}</td>
            <td>{{ assignmentClass(assignment.class_subject_id) }}</td>
            <td>{{ assignmentSubject(assignment.class_subject_id) }}</td>
            <td>{{ (assignment.due_date | date: 'MMM d, y, h:mm a') || '-' }}</td>
          </tr>
}
        </tbody>
      </table>
    </section>
}

    @if (submissions.length) {
<section class="app-card app-table-wrap mt-4">
      <h3 class="section-title mb-4">Recent submissions</h3>
      <table class="app-table">
        <thead><tr><th>Assignment</th><th>Student</th><th>Status</th><th>Submitted</th><th>Response</th><th>Files</th></tr></thead>
        <tbody>
          @for (submission of submissions; track submission) {
<tr>
            <td>{{ assignmentTitle(submission.assignment_id) }}</td>
            <td>{{ studentCode(submission.student_id) }}</td>
            <td><span class="status" [attr.data-status]="submission.status">{{ submission.status }}</span></td>
            <td>{{ submission.submitted_at | date: 'MMM d, y, h:mm a' }}</td>
            <td>
              @if (submission.submission_url) {
<a [href]="submission.submission_url" target="_blank" rel="noreferrer" class="btn-link">Open</a>
}
              @if (!submission.submission_url) {
<span>{{ submission.submission_text || '-' }}</span>
}
            </td>
            <td>
              @if (submission.files?.length) {
<div>
                @for (file of submission.files; track file) {
<a [href]="file.signed_url || '#'" target="_blank" rel="noreferrer" class="btn-link mr-3">{{ file.original_name }}</a>
}
              </div>
}
@else {
-
}

            </td>
          </tr>
}
        </tbody>
      </table>
    </section>
}

    @if (!loading && !error && !assignments.length) {
<section class="app-card page-state">
      <p class="page-state-title">No assignments yet</p>
      <p class="page-state-text">Use the form above to publish the first assignment for one of your classes</p>
    </section>
}
  `
})
export class TeacherAssignmentsComponent implements OnInit {
  private readonly currentUserApi = inject(CurrentUserApi);
  private readonly classSubjectsApi = inject(ClassSubjectsApi);
  private readonly classesApi = inject(ClassesApi);
  private readonly subjectsApi = inject(SubjectsApi);
  private readonly studentsApi = inject(StudentsApi);
  private readonly assignmentsApi = inject(AssignmentsApi);
  private readonly fb = inject(FormBuilder);

  teacherId = '';
  classSubjects: ClassSubjectRow[] = [];
  classes: ClassRow[] = [];
  subjects: SubjectRow[] = [];
  students: StudentSummaryRow[] = [];
  assignments: AssignmentRow[] = [];
  submissions: SubmissionRow[] = [];
  error = '';
  success = '';
  loading = false;

  readonly form = this.fb.group({
    class_subject_id: ['', [Validators.required]],
    title: ['', [Validators.required]],
    description: [''],
    due_date: ['']
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    try {
      this.loading = true;
      this.error = '';
      const me = await this.currentUserApi.me();
      this.teacherId = me.profile?.id || '';
      if (!this.teacherId) {
        this.error = 'Your teacher profile is not linked yet. Ask an administrator to finish your setup.';
        return;
      }

      const [classSubjects, classes, subjects, students, assignments, submissions] = await Promise.all([
        this.classSubjectsApi.listByTeacher(this.teacherId),
        this.classesApi.list(),
        this.subjectsApi.list(),
        this.studentsApi.listSummaries(),
        this.assignmentsApi.listByTeacher(this.teacherId),
        this.assignmentsApi.listSubmissions()
      ]);

      this.classSubjects = classSubjects;
      this.classes = classes;
      this.subjects = subjects;
      this.students = students;
      this.assignments = assignments;
      this.submissions = submissions;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load assignments';
    } finally {
      this.loading = false;
    }
  }

  async submit(): Promise<void> {
    if (this.form.invalid || !this.teacherId) return;

    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const payload = this.form.getRawValue();
      await this.assignmentsApi.create({
        class_subject_id: payload.class_subject_id as string,
        title: payload.title as string,
        description: (payload.description || null) as string | null,
        due_date: (payload.due_date || null) as string | null,
        created_by: this.teacherId
      });
      this.form.reset({ class_subject_id: '', title: '', description: '', due_date: '' });
      await this.load();
      this.success = 'Assignment published.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to create assignment';
    } finally {
      this.loading = false;
    }
  }

  className(id: string): string {
    return this.classes.find((row) => row.id === id)?.class_name || id;
  }

  subjectName(id: string): string {
    return this.subjects.find((row) => row.id === id)?.subject_name || id;
  }

  assignmentClass(classSubjectId: string): string {
    const row = this.classSubjects.find((item) => item.id === classSubjectId);
    return row ? this.className(row.class_id) : '-';
  }

  assignmentSubject(classSubjectId: string): string {
    const row = this.classSubjects.find((item) => item.id === classSubjectId);
    return row ? this.subjectName(row.subject_id) : '-';
  }

  assignmentTitle(assignmentId: string): string {
    return this.assignments.find((item) => item.id === assignmentId)?.title || assignmentId;
  }

  studentCode(studentId: string): string {
    return this.students.find((item) => item.id === studentId)?.student_code || studentId;
  }
}
