import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ClassSubjectsApi } from '../../class-subjects/data/class-subjects.api';
import { ClassSubjectRow } from '../../class-subjects/data/class-subjects.types';
import { ClassesApi } from '../../classes/data/classes.api';
import { ClassRow } from '../../classes/data/classes.types';
import { ReportCardsApi } from '../data/report-cards.api';
import { ReportCardRow } from '../data/report-cards.types';
import { StudentsApi } from '../../students/data/students.api';
import { StudentRow } from '../../students/data/students.types';
import { SubjectsApi } from '../../subjects/data/subjects.api';
import { SubjectRow } from '../../subjects/data/subjects.types';

@Component({
  selector: 'app-admin-reports',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <h2 class="page-title">Report cards</h2>
    <p class="page-subtitle">Generate, review, and publish term report cards from coursework, quizzes, and attendance</p>
    @if (error) {
      <p class="page-error">{{ error }}</p>
    }
    @if (success) {
      <p class="page-success">{{ success }}</p>
    }

    <form [formGroup]="form" (ngSubmit)="generate()" class="app-card mt-4 grid gap-4 md:grid-cols-3">
      <label class="field">
        <span>Student</span>
        <select formControlName="student_id" class="app-input">
          <option value="">Choose a student</option>
          @for (student of students; track student.id) {
            <option [value]="student.id">{{ student.student_code }}</option>
          }
        </select>
      </label>
      <label class="field">
        <span>Class</span>
        <select formControlName="class_id" class="app-input">
          <option value="">Choose a class</option>
          @for (schoolClass of classes; track schoolClass.id) {
            <option [value]="schoolClass.id">{{ schoolClass.class_name }}</option>
          }
        </select>
      </label>
      <label class="field">
        <span>Term</span>
        <input formControlName="term_label" class="app-input" placeholder="Term 1" />
      </label>
      <label class="field">
        <span>Academic year</span>
        <input formControlName="academic_year" class="app-input" placeholder="2025-2026" />
      </label>
      <label class="field">
        <span>Teacher comment</span>
        <input formControlName="teacher_comment" class="app-input" />
      </label>
      <label class="field">
        <span>Admin comment</span>
        <input formControlName="admin_comment" class="app-input" />
      </label>
      <div class="md:col-span-3 flex justify-end">
        <button class="btn-primary" [disabled]="form.invalid || loading">Generate report card</button>
      </div>
    </form>

    @if (cards.length) {
    <section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr><th>Student</th><th>Class</th><th>Term</th><th>Average</th><th>Status</th><th></th></tr></thead>
        <tbody>
          @for (card of cards; track card.id) {
          <tr>
            <td>{{ studentCode(card.student_id) }}</td>
            <td>{{ className(card.class_id) }}</td>
            <td>{{ card.term_label }} / {{ card.academic_year }}</td>
            <td>{{ card.overall_average | number:'1.0-2' }}</td>
            <td><span class="status" [attr.data-status]="card.status">{{ card.status }}</span></td>
            <td><div class="flex justify-end gap-2">
              <button type="button" class="btn-secondary" (click)="viewTranscript(card.student_id)">Transcript</button>
              @if (card.status === 'draft') {
                <button type="button" class="btn-primary" (click)="publish(card.id)">Publish</button>
              }
            </div></td>
          </tr>
          }
        </tbody>
      </table>
    </section>
    }

    @if (transcript.length) {
    <section class="app-card mt-4">
      <h3 class="section-title">Transcript</h3>
      <p class="page-toolbar-meta">{{ transcript.length }} published report cards</p>
      <div class="mt-4 grid gap-4">
        @for (card of transcript; track card.id) {
        <article class="app-panel">
          <h3 class="section-title">{{ className(card.class_id) }} · {{ card.term_label }} {{ card.academic_year }}</h3>
          <p class="page-toolbar-meta mt-1">Average {{ card.overall_average | number:'1.0-2' }} · Attendance {{ card.attendance_rate ?? 0 | number:'1.0-2' }}%</p>
          <div class="mt-3 grid gap-2">
            @for (entry of card.entries; track $index) {
            <div class="app-well">
              <div class="font-medium">{{ subjectName(entry.class_subject_id) }}</div>
              <div class="page-toolbar-meta">Overall {{ entry.overall_score | number:'1.0-2' }} · Grade {{ entry.letter_grade }}</div>
            </div>
            }
          </div>
        </article>
        }
      </div>
    </section>
    }
  `
})
export class AdminReportsComponent implements OnInit {
  private readonly studentsApi = inject(StudentsApi);
  private readonly classesApi = inject(ClassesApi);
  private readonly classSubjectsApi = inject(ClassSubjectsApi);
  private readonly subjectsApi = inject(SubjectsApi);
  private readonly reportCardsApi = inject(ReportCardsApi);
  private readonly fb = inject(FormBuilder);

  students: StudentRow[] = [];
  classes: ClassRow[] = [];
  classSubjects: ClassSubjectRow[] = [];
  subjects: SubjectRow[] = [];
  cards: ReportCardRow[] = [];
  transcript: ReportCardRow[] = [];
  loading = false;
  error = '';
  success = '';

  readonly form = this.fb.group({
    student_id: ['', [Validators.required]],
    class_id: ['', [Validators.required]],
    term_label: ['Term 1', [Validators.required]],
    academic_year: ['2025-2026', [Validators.required]],
    teacher_comment: [''],
    admin_comment: ['']
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    try {
      this.loading = true;
      this.error = '';
      const [students, classes, classSubjects, subjects, cards] = await Promise.all([
        this.studentsApi.list(),
        this.classesApi.list(),
        this.classSubjectsApi.list(),
        this.subjectsApi.list(),
        this.reportCardsApi.list()
      ]);
      this.students = students;
      this.classes = classes;
      this.classSubjects = classSubjects;
      this.subjects = subjects;
      this.cards = cards;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load report cards';
    } finally {
      this.loading = false;
    }
  }

  async generate(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const payload = this.form.getRawValue();
      await this.reportCardsApi.generate({
        student_id: payload.student_id as string,
        class_id: payload.class_id as string,
        term_label: payload.term_label as string,
        academic_year: payload.academic_year as string,
        teacher_comment: payload.teacher_comment || null,
        admin_comment: payload.admin_comment || null
      });
      await this.load();
      this.success = 'Report card generated.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to generate report card';
    } finally {
      this.loading = false;
    }
  }

  async publish(id: string): Promise<void> {
    try {
      this.loading = true;
      this.error = '';
      await this.reportCardsApi.publish(id);
      await this.load();
      this.success = 'Report card published.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to publish report card';
    } finally {
      this.loading = false;
    }
  }

  async viewTranscript(studentId: string): Promise<void> {
    try {
      this.transcript = await this.reportCardsApi.getTranscript(studentId);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load transcript';
    }
  }

  className(id: string): string {
    return this.classes.find((row) => row.id === id)?.class_name || id;
  }

  studentCode(id: string): string {
    return this.students.find((row) => row.id === id)?.student_code || id;
  }

  subjectName(classSubjectId: string): string {
    const classSubject = this.classSubjects.find((row) => row.id === classSubjectId);
    return this.subjects.find((row) => row.id === classSubject?.subject_id)?.subject_name || classSubjectId;
  }
}
