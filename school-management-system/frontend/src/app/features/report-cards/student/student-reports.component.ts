import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { CurrentUserApi } from '../../../core/services/current-user.api';
import { ClassSubjectsApi } from '../../class-subjects/data/class-subjects.api';
import { ClassSubjectRow } from '../../class-subjects/data/class-subjects.types';
import { ClassesApi } from '../../classes/data/classes.api';
import { ClassRow } from '../../classes/data/classes.types';
import { ReportCardsApi } from '../data/report-cards.api';
import { ReportCardSummaryRow } from '../data/report-cards.types';
import { SubjectsApi } from '../../subjects/data/subjects.api';
import { SubjectRow } from '../../subjects/data/subjects.types';

@Component({
  selector: 'app-student-reports',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h2 class="page-title">My reports</h2>
    <p class="page-subtitle">Review your published report cards and long-term transcript records</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}

    @if (loaded && !cards.length) {
<section class="app-card page-state">
      <p class="page-state-title">No report cards published yet</p>
    </section>
}

    @if (cards.length) {
<section class="mt-4 grid gap-4">
      @for (card of cards; track card) {
<article class="app-card">
        <h3 class="section-title">{{ className(card.class_id) }} · {{ card.term_label }} {{ card.academic_year }}</h3>
        <p class="page-toolbar-meta mt-1">Average {{ card.overall_average | number:'1.0-2' }} · Attendance {{ card.attendance_rate ?? 0 | number:'1.0-2' }}%</p>
        <div class="mt-3 grid gap-2">
          @for (entry of card.entries; track entry) {
<div class="app-well">
            <div class="font-medium">{{ subjectName(entry.class_subject_id) }}</div>
            <div class="page-toolbar-meta">Overall {{ entry.overall_score | number:'1.0-2' }} · Grade {{ entry.letter_grade }}</div>
          </div>
}
        </div>
      </article>
}
    </section>
}
  `
})
export class StudentReportsComponent implements OnInit {
  private readonly currentUserApi = inject(CurrentUserApi);
  private readonly classesApi = inject(ClassesApi);
  private readonly classSubjectsApi = inject(ClassSubjectsApi);
  private readonly subjectsApi = inject(SubjectsApi);
  private readonly reportCardsApi = inject(ReportCardsApi);

  studentId = '';
  classes: ClassRow[] = [];
  classSubjects: ClassSubjectRow[] = [];
  subjects: SubjectRow[] = [];
  cards: ReportCardSummaryRow[] = [];
  error = '';
  loaded = false;

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    try {
      const me = await this.currentUserApi.me();
      this.studentId = me.profile?.id || '';
      const [classes, classSubjects, subjects, cards] = await Promise.all([
        this.classesApi.list(),
        this.classSubjectsApi.list(),
        this.subjectsApi.list(),
        this.reportCardsApi.listSummaries()
      ]);
      this.classes = classes;
      this.classSubjects = classSubjects;
      this.subjects = subjects;
      this.cards = cards;
      this.loaded = true;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load reports';
    }
  }

  className(id: string): string {
    return this.classes.find((row) => row.id === id)?.class_name || id;
  }

  subjectName(classSubjectId: string): string {
    const classSubject = this.classSubjects.find((row) => row.id === classSubjectId);
    return this.subjects.find((row) => row.id === classSubject?.subject_id)?.subject_name || classSubjectId;
  }
}
