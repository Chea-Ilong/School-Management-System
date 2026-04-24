import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import {
  ClassRow,
  ClassSubjectRow,
  ReportCardRow,
  StudentRow,
  SubjectRow,
  TeacherApiService
} from '../services/teacher-api.service';

@Component({
  selector: 'app-teacher-reports',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h2 class="page-title">Report Cards</h2>
    <p class="page-subtitle">Review published and draft report cards for students in your assigned classes.</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}

    @if (cards.length) {
<section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr class="text-left text-gray-500"><th>Student</th><th>Class</th><th>Term</th><th>Average</th><th>Status</th><th></th></tr></thead>
        <tbody>
          @for (card of cards; track card) {
<tr class="border-t">
            <td class="py-2">{{ studentCode(card.student_id) }}</td>
            <td>{{ className(card.class_id) }}</td>
            <td>{{ card.term_label }} / {{ card.academic_year }}</td>
            <td>{{ card.overall_average | number:'1.0-2' }}</td>
            <td class="capitalize">{{ card.status }}</td>
            <td><button type="button" class="btn-secondary" (click)="viewTranscript(card.student_id)">Transcript</button></td>
          </tr>
}
        </tbody>
      </table>
    </section>
}

    @if (transcript.length) {
<section class="app-card mt-4">
      <h3 class="font-semibold">Transcript</h3>
      <div class="mt-4 grid gap-4">
        @for (card of transcript; track card) {
<article class="rounded-3xl border border-black/10 p-4">
          <h4 class="font-medium">{{ className(card.class_id) }} · {{ card.term_label }} {{ card.academic_year }}</h4>
          <p class="page-toolbar-meta mt-1">Average {{ card.overall_average | number:'1.0-2' }}</p>
          <div class="mt-3 grid gap-2">
            @for (entry of card.entries; track entry) {
<div class="rounded-2xl bg-black/5 px-4 py-3">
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
  private readonly api = inject(TeacherApiService);

  teacherId = '';
  students: StudentRow[] = [];
  classes: ClassRow[] = [];
  classSubjects: ClassSubjectRow[] = [];
  subjects: SubjectRow[] = [];
  cards: ReportCardRow[] = [];
  transcript: ReportCardRow[] = [];
  error = '';

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    try {
      const me = await this.api.me();
      this.teacherId = me.profile?.id || '';
      const [students, classes, classSubjects, subjects, cards] = await Promise.all([
        this.api.listStudents(),
        this.api.listClasses(),
        this.api.listClassSubjects(this.teacherId),
        this.api.listSubjects(),
        this.api.listReportCards()
      ]);
      this.students = students;
      this.classes = classes;
      this.classSubjects = classSubjects;
      this.subjects = subjects;
      this.cards = cards;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load report cards';
    }
  }

  async viewTranscript(studentId: string): Promise<void> {
    try {
      this.transcript = await this.api.getTranscript(studentId);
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
