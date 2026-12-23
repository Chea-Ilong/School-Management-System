import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { CurrentUserApi } from '../../../core/services/current-user.api';
import { ClassSubjectsApi } from '../../class-subjects/data/class-subjects.api';
import { ClassSubjectRow } from '../../class-subjects/data/class-subjects.types';
import { ClassesApi } from '../../classes/data/classes.api';
import { ClassRow } from '../../classes/data/classes.types';
import { ReportCardsApi } from '../data/report-cards.api';
import { ReportCardSummaryRow } from '../data/report-cards.types';
import { StudentsApi } from '../../students/data/students.api';
import { StudentSummaryRow } from '../../students/data/students.types';
import { SubjectsApi } from '../../subjects/data/subjects.api';
import { SubjectRow } from '../../subjects/data/subjects.types';

@Component({
  selector: 'app-teacher-reports',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h2 class="page-title">Report cards</h2>
    <p class="page-subtitle">Review published and draft report cards for students in your assigned classes</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}

    @if (loaded && !cards.length) {
<section class="app-card page-state">
      <p class="page-state-title">No report cards for your classes yet</p>
    </section>
}

    @if (cards.length) {
<section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr><th>Student</th><th>Class</th><th>Term</th><th>Average</th><th>Status</th><th></th></tr></thead>
        <tbody>
          @for (card of cards; track card) {
<tr>
            <td>{{ studentCode(card.student_id) }}</td>
            <td>{{ className(card.class_id) }}</td>
            <td>{{ card.term_label }} / {{ card.academic_year }}</td>
            <td>{{ card.overall_average | number:'1.0-2' }}</td>
            <td><span class="status" [attr.data-status]="card.status">{{ card.status }}</span></td>
            <td><button type="button" class="btn-secondary" (click)="viewTranscript(card.student_id)">Transcript</button></td>
          </tr>
}
        </tbody>
      </table>
    </section>
}

    @if (transcript.length) {
<section class="app-card mt-4">
      <h3 class="section-title">Transcript</h3>
      <div class="mt-4 grid gap-4">
        @for (card of transcript; track card) {
<article class="app-panel">
          <h4 class="font-medium">{{ className(card.class_id) }} · {{ card.term_label }} {{ card.academic_year }}</h4>
          <p class="page-toolbar-meta mt-1">Average {{ card.overall_average | number:'1.0-2' }}</p>
          <div class="mt-3 grid gap-2">
            @for (entry of card.entries; track entry) {
<div class="app-well">
              <div class="font-medium">{{ subjectName(entry.class_subject_id) }}</div>
              <div class="page-toolbar-meta">Score {{ entry.overall_score | number:'1.0-2' }} · {{ entry.letter_grade }}</div>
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
export class TeacherReportsComponent implements OnInit {
  private readonly currentUserApi = inject(CurrentUserApi);
  private readonly studentsApi = inject(StudentsApi);
  private readonly classesApi = inject(ClassesApi);
  private readonly classSubjectsApi = inject(ClassSubjectsApi);
  private readonly subjectsApi = inject(SubjectsApi);
  private readonly reportCardsApi = inject(ReportCardsApi);

  teacherId = '';
  students: StudentSummaryRow[] = [];
  classes: ClassRow[] = [];
  classSubjects: ClassSubjectRow[] = [];
  subjects: SubjectRow[] = [];
  cards: ReportCardSummaryRow[] = [];
  transcript: ReportCardSummaryRow[] = [];
  error = '';
  loaded = false;

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    try {
      const me = await this.currentUserApi.me();
      this.teacherId = me.profile?.id || '';
      const [students, classes, classSubjects, subjects, cards] = await Promise.all([
        this.studentsApi.listSummaries(),
        this.classesApi.list(),
        this.classSubjectsApi.listByTeacher(this.teacherId),
        this.subjectsApi.list(),
        this.reportCardsApi.listSummaries()
      ]);
      this.students = students;
      this.classes = classes;
      this.classSubjects = classSubjects;
      this.subjects = subjects;
      this.cards = cards;
      this.loaded = true;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load report cards';
    }
  }

  async viewTranscript(studentId: string): Promise<void> {
    try {
      this.transcript = await this.reportCardsApi.getTranscriptSummaries(studentId);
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
