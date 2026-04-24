
import { Component, OnInit, inject } from '@angular/core';
import {
  ClassRow,
  ClassSubjectRow,
  QuizAttemptAnswerRow,
  QuizAttemptRow,
  QuizRow,
  StudentApiService,
  SubjectRow
} from '../services/student-api.service';

@Component({
  selector: 'app-student-quizzes',
  standalone: true,
  imports: [],
  template: `
    <h2 class="page-title">Quizzes</h2>
    <p class="page-subtitle">Take quizzes, retry within attempt limits, and check when essay answers still need grading.</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}
    @if (success) {
<p class="page-success">{{ success }}</p>
}

    @if (quizzes.length) {
<section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr class="text-left text-gray-500"><th>Quiz</th><th>Class</th><th>Attempts</th><th>Latest</th><th></th></tr></thead>
        <tbody>
          @for (quiz of quizzes; track quiz) {
<tr class="border-t">
            <td class="py-2">
              <div class="font-medium">{{ quiz.title }}</div>
              <div class="page-toolbar-meta">{{ quiz.description || 'No description' }}</div>
            </td>
            <td>{{ quizClass(quiz.class_subject_id) }} - {{ quizSubject(quiz.class_subject_id) }}</td>
            <td>{{ attemptsForQuiz(quiz.id).length }} / {{ quiz.attempt_limit }}</td>
            <td>
              @if (latestAttempt(quiz.id); as attempt) {

                {{ attempt.status.replace('_', ' ') }} · {{ attempt.score }} / {{ attempt.max_score }}
              
}
@else {
No attempts yet
}
              
            </td>
            <td><button type="button" class="btn-secondary" (click)="openQuiz(quiz)">Open</button></td>
          </tr>
}
        </tbody>
      </table>
    </section>
}

    @if (activeQuiz) {
<section class="app-card mt-4">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 class="font-semibold">{{ activeQuiz.title }}</h3>
          <p class="page-toolbar-meta mt-1">{{ activeQuiz.description || 'No description' }}</p>
        </div>
        <div class="text-right page-toolbar-meta">
          <div>{{ activeQuiz.questions.length }} question(s)</div>
          <div>{{ attemptsForQuiz(activeQuiz.id).length }} / {{ activeQuiz.attempt_limit }} attempts used</div>
        </div>
      </div>

      @for (question of activeQuiz.questions; track question; let questionIndex = $index) {
<article class="mt-4 rounded-3xl border border-black/10 p-4">
        <h4 class="font-medium">{{ questionIndex + 1 }}. {{ question.prompt }}</h4>
        <div class="page-toolbar-meta mt-1">{{ question.points }} point(s) · {{ question.question_type.replace('_', ' ') }}</div>
        @if (question.question_type === 'multiple_choice') {
<div class="mt-3 grid gap-2">
          @for (option of question.options; track option; let optionIndex = $index) {
<label class="flex gap-3 rounded-2xl border border-black/10 p-3">
            <input type="radio" [name]="'question-' + question.id" [checked]="selectedOption(question.id) === optionIndex" (change)="setOptionAnswer(question.id, optionIndex)" />
            <span>{{ option }}</span>
          </label>
}
        </div>
}
@else {

          <textarea class="app-input mt-3 min-h-28" [value]="essayAnswer(question.id)" (input)="setEssayAnswerFromEvent(question.id, $event)" placeholder="Write your response"></textarea>
        
}
        
      </article>
}

      <div class="mt-4 flex items-center justify-between gap-3">
        <span class="page-toolbar-meta">Remaining attempts: {{ remainingAttempts(activeQuiz) }}</span>
        <button type="button" class="btn-primary" [disabled]="remainingAttempts(activeQuiz) <= 0 || submitting" (click)="submitQuiz()">Submit Attempt</button>
      </div>

      @if (attemptsForQuiz(activeQuiz.id).length) {
<div class="mt-4 grid gap-3">
        @for (attempt of attemptsForQuiz(activeQuiz.id); track attempt) {
<article class="rounded-3xl border border-black/10 p-4">
          <div class="flex items-center justify-between gap-3">
            <div class="font-medium">Attempt {{ attempt.attempt_number }}</div>
            <div class="page-toolbar-meta">{{ attempt.status.replace('_', ' ') }}</div>
          </div>
          <div class="page-toolbar-meta mt-1">Score {{ attempt.score }} / {{ attempt.max_score }}</div>
          @if (attempt.feedback) {
<p class="mt-2">{{ attempt.feedback }}</p>
}
        </article>
}
      </div>
}
    </section>
}
  `
})
export class StudentQuizzesComponent implements OnInit {
  private readonly api = inject(StudentApiService);

  classSubjects: ClassSubjectRow[] = [];
  classes: ClassRow[] = [];
  subjects: SubjectRow[] = [];
  quizzes: QuizRow[] = [];
  attempts: QuizAttemptRow[] = [];
  activeQuiz: QuizRow | null = null;
  answers: Record<string, number | string> = {};
  error = '';
  success = '';
  loading = true;
  submitting = false;

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    try {
      this.loading = true;
      const [classSubjects, classes, subjects, quizzes, attempts] = await Promise.all([
        this.api.listClassSubjects(),
        this.api.listClasses(),
        this.api.listSubjects(),
        this.api.listQuizzes(),
        this.api.listQuizAttempts()
      ]);
      this.classSubjects = classSubjects;
      this.classes = classes;
      this.subjects = subjects;
      this.quizzes = quizzes;
      this.attempts = attempts;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load quizzes';
    } finally {
      this.loading = false;
    }
  }

  attemptsForQuiz(quizId: string): QuizAttemptRow[] {
    return this.attempts.filter((attempt) => attempt.quiz_id === quizId).sort((a, b) => b.attempt_number - a.attempt_number);
  }

  latestAttempt(quizId: string): QuizAttemptRow | undefined {
    return this.attemptsForQuiz(quizId)[0];
  }

  remainingAttempts(quiz: QuizRow): number {
    return Math.max(quiz.attempt_limit - this.attemptsForQuiz(quiz.id).length, 0);
  }

  openQuiz(quiz: QuizRow): void {
    this.activeQuiz = quiz;
    this.answers = {};
    this.error = '';
    this.success = '';
  }

  setOptionAnswer(questionId: string, optionIndex: number): void {
    this.answers = { ...this.answers, [questionId]: optionIndex };
  }

  setEssayAnswer(questionId: string, value: string): void {
    this.answers = { ...this.answers, [questionId]: value };
  }

  setEssayAnswerFromEvent(questionId: string, event: Event): void {
    const target = event.target;
    this.setEssayAnswer(questionId, target instanceof HTMLTextAreaElement ? target.value : '');
  }

  selectedOption(questionId: string): number | undefined {
    const value = this.answers[questionId];
    return typeof value === 'number' ? value : undefined;
  }

  essayAnswer(questionId: string): string {
    const value = this.answers[questionId];
    return typeof value === 'string' ? value : '';
  }

  async submitQuiz(): Promise<void> {
    if (!this.activeQuiz) {
      return;
    }

    const missingAnswer = this.activeQuiz.questions.some((question) => {
      const value = this.answers[question.id];
      return question.question_type === 'multiple_choice' ? value === undefined : !String(value || '').trim();
    });
    if (missingAnswer) {
      this.error = 'Answer every question before submitting the quiz.';
      return;
    }

    try {
      this.submitting = true;
      this.error = '';
      this.success = '';
      const payload: QuizAttemptAnswerRow[] = this.activeQuiz.questions.map((question) => ({
        question_id: question.id,
        selected_option: question.question_type === 'multiple_choice' ? Number(this.answers[question.id]) : null,
        response_text: question.question_type === 'essay' ? String(this.answers[question.id] || '') : null
      }));
      await this.api.submitQuizAttempt(this.activeQuiz.id, payload);
      await this.load();
      this.success = 'Quiz attempt submitted.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to submit quiz';
    } finally {
      this.submitting = false;
    }
  }

  quizClass(classSubjectId: string): string {
    const classSubject = this.classSubjects.find((row) => row.id === classSubjectId);
    return this.classes.find((row) => row.id === classSubject?.class_id)?.class_name || '-';
  }

  quizSubject(classSubjectId: string): string {
    const classSubject = this.classSubjects.find((row) => row.id === classSubjectId);
    return this.subjects.find((row) => row.id === classSubject?.subject_id)?.subject_name || '-';
  }
}
