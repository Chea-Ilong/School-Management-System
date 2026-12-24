import { DatePipe } from '@angular/common';

import { Component, OnInit, inject } from '@angular/core';
import { CurrentUserApi } from '../../../core/services/current-user.api';
import { ClassSubjectsApi } from '../../class-subjects/data/class-subjects.api';
import { ClassSubjectOption } from '../../class-subjects/data/class-subjects.types';
import { ClassesApi } from '../../classes/data/classes.api';
import { QuizzesApi } from '../data/quizzes.api';
import {
  QuizAttemptRow,
  QuizBankQuestionPayload,
  QuizBankQuestionRow,
  QuizCreatePayload,
  QuizReviewPayload,
  QuizRow
} from '../data/quizzes.types';
import { StudentsApi } from '../../students/data/students.api';
import { StudentSummaryRow } from '../../students/data/students.types';
import { SubjectsApi } from '../../subjects/data/subjects.api';
import { QuizBuilderComponent } from './quiz-builder.component';
import { QuizQuestionBankComponent } from './quiz-question-bank.component';
import { QuizReviewComponent } from './quiz-review.component';

@Component({
  selector: 'app-teacher-quizzes',
  standalone: true,
  imports: [DatePipe, QuizQuestionBankComponent, QuizBuilderComponent, QuizReviewComponent],
  template: `
    <h2 class="page-title">Quizzes</h2>
    <p class="page-subtitle">Build reusable questions, publish quizzes with attempt limits, and manually grade essay responses</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}
    @if (success) {
<p class="page-success">{{ success }}</p>
}

    <app-quiz-question-bank #bank [classSubjects]="classSubjectOptions" [bankQuestions]="bankQuestions" [loading]="loading" (save)="saveBankQuestion($event, bank)" (pick)="builder.addBankQuestion($event)" />

    <app-quiz-builder #builder [classSubjects]="classSubjectOptions" [loading]="loading" (publish)="publishQuiz($event, builder)" />

    @if (quizzes.length) {
<section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr><th>Quiz</th><th>Questions</th><th>Attempts allowed</th><th>Available</th></tr></thead>
        <tbody>
          @for (quiz of quizzes; track quiz) {
<tr>
            <td>
              <div class="font-medium">{{ quiz.title }}</div>
              <div class="page-toolbar-meta">{{ quiz.description || 'No description' }}</div>
            </td>
            <td>{{ quiz.questions.length }}</td>
            <td>{{ quiz.attempt_limit }}</td>
            <td>{{ (quiz.available_from | date: 'MMM d, y, h:mm a') || 'Open now' }} to {{ (quiz.due_date | date: 'MMM d, y, h:mm a') || 'no closing date' }}</td>
          </tr>
}
        </tbody>
      </table>
    </section>
}

    @if (attempts.length) {
<section class="app-card app-table-wrap mt-4">
      <h3 class="section-title mb-4">Attempts</h3>
      <table class="app-table">
        <thead><tr><th>Quiz</th><th>Student</th><th>Attempt</th><th>Status</th><th>Score</th><th></th></tr></thead>
        <tbody>
          @for (attempt of attempts; track attempt) {
<tr>
            <td>{{ quizTitle(attempt.quiz_id) }}</td>
            <td>{{ studentCode(attempt.student_id) }}</td>
            <td>{{ attempt.attempt_number }}</td>
            <td><span class="status" [attr.data-status]="attempt.status">{{ attempt.status.replace('_', ' ') }}</span></td>
            <td>{{ attempt.score }} / {{ attempt.max_score }}</td>
            <td><button type="button" class="btn-secondary" (click)="openReview(attempt)">Review</button></td>
          </tr>
}
        </tbody>
      </table>
    </section>
}

    @if (activeAttempt && activeQuiz) {
<app-quiz-review [attempt]="activeAttempt" [quiz]="activeQuiz" [studentCode]="studentCode(activeAttempt.student_id)" (save)="saveReview($event)" />
}
  `
})
export class TeacherQuizzesComponent implements OnInit {
  private readonly currentUserApi = inject(CurrentUserApi);
  private readonly classSubjectsApi = inject(ClassSubjectsApi);
  private readonly classesApi = inject(ClassesApi);
  private readonly subjectsApi = inject(SubjectsApi);
  private readonly studentsApi = inject(StudentsApi);
  private readonly quizzesApi = inject(QuizzesApi);

  teacherId = '';
  classSubjectOptions: ClassSubjectOption[] = [];
  students: StudentSummaryRow[] = [];
  quizzes: QuizRow[] = [];
  attempts: QuizAttemptRow[] = [];
  bankQuestions: QuizBankQuestionRow[] = [];
  activeAttempt: QuizAttemptRow | null = null;
  activeQuiz: QuizRow | null = null;
  error = '';
  success = '';
  loading = false;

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
        this.error = 'Your teacher profile is not linked yet.';
        return;
      }

      const [classSubjects, classes, subjects, students, quizzes, attempts, bankQuestions] = await Promise.all([
        this.classSubjectsApi.listByTeacher(this.teacherId),
        this.classesApi.list(),
        this.subjectsApi.list(),
        this.studentsApi.listSummaries(),
        this.quizzesApi.list(),
        this.quizzesApi.listAttempts(),
        this.quizzesApi.listBankQuestions()
      ]);
      this.classSubjectOptions = classSubjects.map((row) => {
        const className = classes.find((item) => item.id === row.class_id)?.class_name || row.class_id;
        const subjectName = subjects.find((item) => item.id === row.subject_id)?.subject_name || row.subject_id;
        return { id: row.id, label: `${className} - ${subjectName}` };
      });
      this.students = students;
      this.quizzes = quizzes;
      this.attempts = attempts;
      this.bankQuestions = bankQuestions;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load quizzes';
    } finally {
      this.loading = false;
    }
  }

  async saveBankQuestion(payload: QuizBankQuestionPayload, bank: QuizQuestionBankComponent): Promise<void> {
    try {
      await this.quizzesApi.createBankQuestion(payload);
      bank.reset();
      await this.load();
      this.success = 'Question bank entry saved.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to save question bank entry';
    }
  }

  async publishQuiz(payload: QuizCreatePayload, builder: QuizBuilderComponent): Promise<void> {
    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      await this.quizzesApi.create(payload);
      builder.reset();
      await this.load();
      this.success = 'Quiz published.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to publish quiz';
    } finally {
      this.loading = false;
    }
  }

  openReview(attempt: QuizAttemptRow): void {
    // A copy, so pressing Review again on the open attempt discards unsaved edits.
    this.activeAttempt = { ...attempt };
    this.activeQuiz = this.quizzes.find((quiz) => quiz.id === attempt.quiz_id) || null;
  }

  async saveReview(payload: QuizReviewPayload): Promise<void> {
    if (!this.activeAttempt) {
      return;
    }

    try {
      await this.quizzesApi.reviewAttempt(this.activeAttempt.id, payload);
      await this.load();
      this.success = 'Quiz review saved.';
      this.activeAttempt = null;
      this.activeQuiz = null;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to review quiz';
    }
  }

  studentCode(id: string): string {
    return this.students.find((row) => row.id === id)?.student_code || id;
  }

  quizTitle(id: string): string {
    return this.quizzes.find((row) => row.id === id)?.title || id;
  }
}
