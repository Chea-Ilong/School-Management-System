import { DatePipe } from '@angular/common';

import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AssignmentsApi } from '../data/assignments.api';
import { StudentAssignmentRow, SubmissionRow } from '../data/assignments.types';
import { ClassSubjectsApi } from '../../class-subjects/data/class-subjects.api';
import { ClassSubjectRow } from '../../class-subjects/data/class-subjects.types';
import { ClassesApi } from '../../classes/data/classes.api';
import { ClassRow } from '../../classes/data/classes.types';
import { EnrollmentsApi } from '../../enrollments/data/enrollments.api';
import { EnrollmentRow } from '../../enrollments/data/enrollments.types';
import { SubjectsApi } from '../../subjects/data/subjects.api';
import { SubjectRow } from '../../subjects/data/subjects.types';

@Component({
  selector: 'app-student-my-assignments',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule],
  template: `
    <h2 class="page-title">My assignments</h2>
    <p class="page-subtitle">Track work due for your classes and submit it from one place</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}
    @if (success) {
<p class="page-success">{{ success }}</p>
}
    @if (loading) {
<section class="app-card page-state">
      <p class="page-state-title">Loading assignments</p>
      <p class="page-state-text">Collecting assignments, subjects, and your current submissions</p>
    </section>
}

    @if (!loading && filteredAssignments.length) {
<section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr><th>Title</th><th>Class</th><th>Subject</th><th>Due</th><th>Status</th><th>Submitted</th><th>Files</th></tr></thead>
        <tbody>
          @for (assignment of filteredAssignments; track assignment) {
<tr>
            <td>{{ assignment.title }}</td>
            <td>{{ classNameByAssignment(assignment.class_subject_id) }}</td>
            <td>{{ subjectNameByAssignment(assignment.class_subject_id) }}</td>
            <td>{{ (assignment.due_date | date: 'MMM d, y, h:mm a') || '-' }}</td>
            <td><span class="status" [attr.data-status]="submissionForAssignment(assignment.id)?.status">{{ submissionForAssignment(assignment.id)?.status || 'not submitted' }}</span></td>
            <td>{{ (submissionForAssignment(assignment.id)?.submitted_at | date: 'MMM d, y, h:mm a') || '-' }}</td>
            <td>
              @if (submissionForAssignment(assignment.id)?.files?.length) {
<div>
                @for (file of submissionForAssignment(assignment.id)?.files; track file) {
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

    @if (!loading && filteredAssignments.length) {
<form [formGroup]="form" (ngSubmit)="submit()" class="app-card mt-4 grid gap-4 md:grid-cols-3">
      <label class="field">
        <span>Assignment</span>
        <select formControlName="assignment_id" class="app-input">
          <option value="">Choose an assignment</option>
          @for (assignment of filteredAssignments; track assignment) {
<option [value]="assignment.id">{{ assignment.title }}</option>
}
        </select>
      </label>
      <label class="field">
        <span>Link to your work</span>
        <input formControlName="submission_url" class="app-input" />
      </label>
      <label class="field">
        <span>Note</span>
        <input formControlName="submission_text" class="app-input" />
      </label>
      <label class="field">
        <span>Files (optional)</span>
        <input type="file" multiple (change)="onFilesSelected($event)" class="app-input" />
      </label>
      <button class="btn-primary" [disabled]="form.invalid || loading">Submit</button>
    </form>
}
    @if (selectedFiles.length) {
<p class="page-toolbar-meta mt-2">Files selected: {{ selectedFiles.length }}</p>
}

    @if (!loading && !error && !filteredAssignments.length) {
<section class="app-card page-state">
      <p class="page-state-title">No assignments right now</p>
      <p class="page-state-text">New assignment work will appear here when your teachers publish it</p>
    </section>
}
  `
})
export class StudentMyAssignmentsComponent implements OnInit {
  private readonly enrollmentsApi = inject(EnrollmentsApi);
  private readonly classSubjectsApi = inject(ClassSubjectsApi);
  private readonly assignmentsApi = inject(AssignmentsApi);
  private readonly classesApi = inject(ClassesApi);
  private readonly subjectsApi = inject(SubjectsApi);
  private readonly fb = inject(FormBuilder);

  enrollments: EnrollmentRow[] = [];
  classSubjects: ClassSubjectRow[] = [];
  assignments: StudentAssignmentRow[] = [];
  classes: ClassRow[] = [];
  subjects: SubjectRow[] = [];
  submissions: SubmissionRow[] = [];
  filteredAssignments: StudentAssignmentRow[] = [];
  selectedFiles: File[] = [];
  error = '';
  success = '';
  loading = true;

  readonly form = this.fb.group({
    assignment_id: ['', [Validators.required]],
    submission_url: [''],
    submission_text: ['']
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    try {
      this.loading = true;
      this.error = '';
      const [enrollments, classSubjects, assignments, classes, subjects, submissions] = await Promise.all([
        this.enrollmentsApi.list(),
        this.classSubjectsApi.list(),
        this.assignmentsApi.listForCurrentStudent(),
        this.classesApi.list(),
        this.subjectsApi.list(),
        this.assignmentsApi.listSubmissions()
      ]);

      this.enrollments = enrollments;
      this.classSubjects = classSubjects;
      this.assignments = assignments;
      this.classes = classes;
      this.subjects = subjects;
      this.submissions = submissions;

      const enrolledClassIds = new Set(enrollments.map((row) => row.class_id));
      const allowedClassSubjectIds = new Set(classSubjects.filter((row) => enrolledClassIds.has(row.class_id)).map((row) => row.id));
      this.filteredAssignments = assignments.filter((row) => allowedClassSubjectIds.has(row.class_subject_id));
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load assignments';
    } finally {
      this.loading = false;
    }
  }

  async submit(): Promise<void> {
    if (this.form.invalid) return;

    const payload = this.form.getRawValue();
    if (!payload.submission_text && !payload.submission_url && !this.selectedFiles.length) {
      this.error = 'Add a note, a URL, or at least one file.';
      return;
    }

    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const formData = new FormData();
      formData.append('assignment_id', payload.assignment_id as string);
      if (payload.submission_text) formData.append('submission_text', payload.submission_text);
      if (payload.submission_url) formData.append('submission_url', payload.submission_url);
      this.selectedFiles.forEach((file) => formData.append('files', file));

      await this.assignmentsApi.saveSubmission(formData);
      this.form.reset({ assignment_id: '', submission_url: '', submission_text: '' });
      this.selectedFiles = [];
      await this.load();
      this.success = 'Assignment submitted.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to submit assignment';
    } finally {
      this.loading = false;
    }
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFiles = Array.from(input.files || []);
  }

  submissionForAssignment(assignmentId: string): SubmissionRow | undefined {
    return this.submissions.find((row) => row.assignment_id === assignmentId);
  }

  classNameByAssignment(classSubjectId: string): string {
    const classSubject = this.classSubjects.find((row) => row.id === classSubjectId);
    return this.classes.find((row) => row.id === classSubject?.class_id)?.class_name || '-';
  }

  subjectNameByAssignment(classSubjectId: string): string {
    const classSubject = this.classSubjects.find((row) => row.id === classSubjectId);
    return this.subjects.find((row) => row.id === classSubject?.subject_id)?.subject_name || '-';
  }
}
