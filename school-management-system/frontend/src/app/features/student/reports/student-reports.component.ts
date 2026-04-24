import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import {
  ClassRow,
  ClassSubjectRow,
  ReportCardRow,
  StudentApiService,
  SubjectRow
} from '../services/student-api.service';

@Component({
  selector: 'app-student-reports',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h2 class="page-title">My Reports</h2>
    <p class="page-subtitle">Review your published report cards and long-term transcript records.</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}

    @if (cards.length) {
<section class="app-card mt-4 grid gap-4">
      @for (card of cards; track card) {
<article class="rounded-3xl border border-black/10 p-4">
        <h3 class="font-semibold">{{ className(card.class_id) }} · {{ card.term_label }} {{ card.academic_year }}</h3>
        <p class="page-toolbar-meta mt-1">Average {{ card.overall_average | number:'1.0-2' }} · Attendance {{ card.attendance_rate ?? 0 | number:'1.0-2' }}%</p>
        <div class="mt-3 grid gap-2">
          @for (entry of card.entries; track entry) {
<div class="rounded-2xl bg-black/5 px-4 py-3">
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
  private readonly api = inject(StudentApiService);

  studentId = '';
  classes: ClassRow[] = [];
  classSubjects: ClassSubjectRow[] = [];
  subjects: SubjectRow[] = [];
  cards: ReportCardRow[] = [];
  error = '';

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    try {
      const me = await this.api.me();
      this.studentId = me.profile?.id || '';
      const [classes, classSubjects, subjects, cards] = await Promise.all([
        this.api.listClasses(),
        this.api.listClassSubjects(),
        this.api.listSubjects(),
        this.api.listReportCards()
      ]);
      this.classes = classes;
      this.classSubjects = classSubjects;
      this.subjects = subjects;
      this.cards = cards;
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
