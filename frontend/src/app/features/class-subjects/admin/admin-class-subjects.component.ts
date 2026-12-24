import { Component, OnInit, inject } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ClassSubjectsApi } from '../data/class-subjects.api';
import { ClassSubjectRow } from '../data/class-subjects.types';
import { ClassesApi } from '../../classes/data/classes.api';
import { ClassRow } from '../../classes/data/classes.types';
import { SubjectsApi } from '../../subjects/data/subjects.api';
import { SubjectRow } from '../../subjects/data/subjects.types';
import { TeachersApi } from '../../teachers/data/teachers.api';
import { TeacherRow } from '../../teachers/data/teachers.types';
import { LoadingSkeletonComponent } from '../../../shared/components/loading-skeleton/loading-skeleton.component';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-admin-class-subjects',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, LoadingSkeletonComponent],
  template: `
    <h2 class="page-title">Class subject assignments</h2>
    <p class="page-subtitle">Connect each class and subject to the teacher responsible for delivery</p>
    @if (error) {
      <p class="page-error">{{ error }}</p>
    }
    @if (success) {
      <p class="page-success">{{ success }}</p>
    }
    <div class="page-toolbar">
      <p class="page-toolbar-meta">{{ total }} teaching assignments</p>
      <p class="page-toolbar-meta">{{ teachers.length }} teachers available for assignment</p>
    </div>

    <form [formGroup]="form" (ngSubmit)="add()" class="app-card mt-4 grid gap-4 md:grid-cols-4">
      <label class="field">
        <span>Class</span>
        <select formControlName="class_id" class="app-input">
          <option value="">Choose a class</option>
          @for (c of classes; track c.id) {
            <option [value]="c.id">{{ c.class_name }}</option>
          }
        </select>
      </label>
      <label class="field">
        <span>Subject</span>
        <select formControlName="subject_id" class="app-input">
          <option value="">Choose a subject</option>
          @for (s of subjects; track s.id) {
            <option [value]="s.id">{{ s.subject_name }}</option>
          }
        </select>
      </label>
      <label class="field">
        <span>Teacher</span>
        <select formControlName="teacher_id" class="app-input">
          <option value="">Choose a teacher</option>
          @for (t of teachers; track t.id) {
            <option [value]="t.id">{{ t.teacher_code }}</option>
          }
        </select>
      </label>
      <button class="btn-primary" [disabled]="form.invalid || loading">Assign</button>
    </form>

    <section class="list-toolbar">
      <input class="app-input" placeholder="Search class, subject or teacher" aria-label="Search class, subject or teacher" [(ngModel)]="searchTerm" (input)="applySearch()" />
      <select class="app-input" aria-label="Rows per page" [(ngModel)]="limit" (change)="load(1)">
        <option [ngValue]="10">10 per page</option>
        <option [ngValue]="20">20 per page</option>
        <option [ngValue]="50">50 per page</option>
      </select>
      <button class="btn-secondary" (click)="exportCsv()">Export CSV</button>
    </section>

    @if (loading && !classSubjects.length) {
      <app-loading-skeleton [rows]="6"></app-loading-skeleton>
    }

    @if (filteredClassSubjects.length) {
    <section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr><th>Class</th><th>Subject</th><th>Teacher</th><th></th></tr></thead>
        <tbody>
          @for (r of filteredClassSubjects; track r.id) {
          <tr>
            <td>{{ className(r.class_id) }}</td>
            <td>{{ subjectName(r.subject_id) }}</td>
            <td>{{ teacherCode(r.teacher_id) }}</td>
            <td><button class="btn-link-danger" (click)="remove(r.id)">Delete</button></td>
          </tr>
          }
        </tbody>
      </table>

      <div class="page-toolbar mt-4">
        <p class="page-toolbar-meta">Page {{ page }} of {{ totalPages }} · {{ total }} total assignments</p>
        <div class="flex gap-2">
          <button class="btn-secondary" (click)="load(page - 1)" [disabled]="page <= 1">Previous</button>
          <button class="btn-secondary" (click)="load(page + 1)" [disabled]="page >= totalPages">Next</button>
        </div>
      </div>
    </section>
    }

    @if (!loading && !error && !filteredClassSubjects.length) {
    <section class="app-card page-state">
      <p class="page-state-title">No teaching assignments yet</p>
      <p class="page-state-text">Assign a teacher to a class and subject combination to unlock attendance and grading</p>
    </section>
    }
  `
})
export class AdminClassSubjectsComponent implements OnInit {
  private readonly classSubjectsApi = inject(ClassSubjectsApi);
  private readonly classesApi = inject(ClassesApi);
  private readonly subjectsApi = inject(SubjectsApi);
  private readonly teachersApi = inject(TeachersApi);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  loading = true;
  error = '';
  success = '';
  classSubjects: ClassSubjectRow[] = [];
  filteredClassSubjects: ClassSubjectRow[] = [];
  classes: ClassRow[] = [];
  subjects: SubjectRow[] = [];
  teachers: TeacherRow[] = [];
  searchTerm = '';
  page = 1;
  limit = 10;
  total = 0;
  totalPages = 1;

  readonly form = this.fb.group({
    class_id: ['', [Validators.required]],
    subject_id: ['', [Validators.required]],
    teacher_id: ['', [Validators.required]]
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(page = this.page): Promise<void> {
    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const [classSubjectResponse, classes, subjects, teachers] = await Promise.all([
        this.classSubjectsApi.listPage(page, this.limit),
        this.classesApi.list(),
        this.subjectsApi.list(),
        this.teachersApi.list()
      ]);
      this.page = classSubjectResponse.meta.page;
      this.limit = classSubjectResponse.meta.limit;
      this.total = classSubjectResponse.meta.total;
      this.totalPages = classSubjectResponse.meta.totalPages;
      this.classSubjects = classSubjectResponse.rows;
      this.applySearch();
      this.classes = classes;
      this.subjects = subjects;
      this.teachers = teachers;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load class-subject assignments';
      this.toast.error(this.error);
    } finally {
      this.loading = false;
    }
  }

  async add(): Promise<void> {
    if (this.form.invalid) return;
    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const payload = this.form.getRawValue();
      await this.classSubjectsApi.create({
        class_id: payload.class_id as string,
        subject_id: payload.subject_id as string,
        teacher_id: payload.teacher_id as string
      });
      this.form.reset({ class_id: '', subject_id: '', teacher_id: '' });
      await this.load(this.page);
      this.success = 'Teaching assignment created.';
      this.toast.success(this.success);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to create class-subject assignment';
      this.toast.error(this.error);
    } finally {
      this.loading = false;
    }
  }

  async remove(id: string): Promise<void> {
    const confirmed = window.confirm('Delete this class-subject assignment? This action cannot be undone.');
    if (!confirmed) return;

    try {
      this.error = '';
      this.success = '';
      await this.classSubjectsApi.remove(id);
      await this.load(this.page);
      this.success = 'Teaching assignment removed.';
      this.toast.success(this.success);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to delete class-subject assignment';
      this.toast.error(this.error);
    }
  }

  className(id: string): string { return this.classes.find((x) => x.id === id)?.class_name || id; }
  subjectName(id: string): string { return this.subjects.find((x) => x.id === id)?.subject_name || id; }
  teacherCode(id: string): string { return this.teachers.find((x) => x.id === id)?.teacher_code || id; }

  applySearch(): void {
    const term = this.searchTerm.trim().toLowerCase();
    if (!term) {
      this.filteredClassSubjects = [...this.classSubjects];
      return;
    }

    this.filteredClassSubjects = this.classSubjects.filter((row) =>
      `${this.className(row.class_id)} ${this.subjectName(row.subject_id)} ${this.teacherCode(row.teacher_id)}`
        .toLowerCase()
        .includes(term)
    );
  }

  exportCsv(): void {
    const lines = [
      'id,class,subject,teacher',
      ...this.filteredClassSubjects.map((row) => [
        row.id,
        this.wrap(this.className(row.class_id)),
        this.wrap(this.subjectName(row.subject_id)),
        this.wrap(this.teacherCode(row.teacher_id))
      ].join(','))
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `class-subjects-page-${this.page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  private wrap(value: string): string {
    return `"${String(value || '').replace(/"/g, '""')}"`;
  }
}
