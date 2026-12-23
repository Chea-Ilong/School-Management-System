
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { CurrentUserApi } from '../../../core/services/current-user.api';
import { ClassSubjectsApi } from '../../class-subjects/data/class-subjects.api';
import { ClassSubjectRow } from '../../class-subjects/data/class-subjects.types';
import { ClassesApi } from '../../classes/data/classes.api';
import { ClassRow } from '../../classes/data/classes.types';
import { QuizzesApi } from '../../quizzes/data/quizzes.api';
import { QuizAttemptRow, QuizBankQuestionRow, QuizQuestionRow, QuizRow } from '../../quizzes/data/quizzes.types';
import { StudentsApi } from '../../students/data/students.api';
import { StudentSummaryRow } from '../../students/data/students.types';
import { SubjectsApi } from '../../subjects/data/subjects.api';
import { SubjectRow } from '../../subjects/data/subjects.types';

interface QuizDraftQuestion {
  prompt: string;
  questionType: 'multiple_choice' | 'essay';
  options: string[];
  correctOption: number;
  points: number;
  expectedAnswer: string;
  bankQuestionId: string | null;
}

@Component({
  selector: 'app-teacher-quizzes',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule],
  template: `
    <h2 class="page-title">Quizzes</h2>
    <p class="page-subtitle">Build reusable questions, publish quizzes with attempt limits, and manually grade essay responses.</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}
    @if (success) {
<p class="page-success">{{ success }}</p>
}

    <section class="app-card mt-4">
      <h3 class="font-semibold">Question Bank</h3>
      <form [formGroup]="bankForm" (ngSubmit)="saveBankQuestion()" class="mt-4 grid gap-3 md:grid-cols-3">
        <select formControlName="class_subject_id" class="app-input">
          <option value="">Optional class subject</option>
          @for (cs of classSubjects; track cs) {
<option [value]="cs.id">{{ className(cs.class_id) }} - {{ subjectName(cs.subject_id) }}</option>
}
        </select>
        <input formControlName="prompt" class="app-input" placeholder="Question prompt" />
        <select formControlName="question_type" class="app-input">
          <option value="multiple_choice">Multiple choice</option>
          <option value="essay">Essay</option>
        </select>
        <input formControlName="option_a" class="app-input" placeholder="Option A" />
        <input formControlName="option_b" class="app-input" placeholder="Option B" />
        <input formControlName="expected_answer" class="app-input" placeholder="Expected answer for essay" />
        <input type="number" formControlName="correct_option" min="0" max="3" class="app-input" placeholder="Correct option index" />
        <input type="number" formControlName="default_points" min="1" max="100" class="app-input" placeholder="Default points" />
        <div class="md:col-span-3 flex justify-end">
          <button class="btn-secondary" [disabled]="bankForm.invalid || loading">Save To Bank</button>
        </div>
      </form>

      @if (bankQuestions.length) {
<div class="mt-4 grid gap-3">
        @for (bankQuestion of bankQuestions; track bankQuestion) {
<button type="button" class="rounded-3xl border border-black/10 p-4 text-left" (click)="addBankQuestion(bankQuestion.id)">
          <div class="flex items-center justify-between gap-3">
            <span class="font-medium">{{ bankQuestion.prompt }}</span>
            <span class="page-toolbar-meta capitalize">{{ bankQuestion.question_type.replace('_', ' ') }}</span>
          </div>
          <div class="page-toolbar-meta mt-1">{{ bankQuestion.default_points }} point(s)</div>
        </button>
}
      </div>
}
    </section>

    <section class="app-card mt-4">
      <h3 class="font-semibold">Publish Quiz</h3>
      <form [formGroup]="form" (ngSubmit)="submit()" class="mt-4 grid gap-3 md:grid-cols-5">
        <select formControlName="class_subject_id" class="app-input">
          <option value="">Class Subject</option>
          @for (cs of classSubjects; track cs) {
<option [value]="cs.id">{{ className(cs.class_id) }} - {{ subjectName(cs.subject_id) }}</option>
}
        </select>
        <input formControlName="title" placeholder="Quiz title" class="app-input" />
        <input formControlName="description" placeholder="Description" class="app-input" />
        <input type="datetime-local" formControlName="available_from" class="app-input" />
        <input type="datetime-local" formControlName="due_date" class="app-input" />
        <input type="number" min="1" max="600" formControlName="time_limit_minutes" placeholder="Time limit (minutes)" class="app-input" />
        <input type="number" min="1" max="20" formControlName="attempt_limit" placeholder="Attempt limit" class="app-input" />
        <div class="md:col-span-5 flex justify-end">
          <button type="submit" class="btn-primary" [disabled]="form.invalid || loading">Publish Quiz</button>
        </div>
      </form>

      <div class="mt-4 grid gap-4">
        @for (question of questions; track question; let questionIndex = $index) {
<article class="rounded-3xl border border-black/10 p-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h4 class="font-semibold">Question {{ questionIndex + 1 }}</h4>
            @if (questions.length > 1) {
<button type="button" class="btn-secondary" (click)="removeQuestion(questionIndex)">Remove</button>
}
          </div>

          <div class="mt-3 grid gap-3">
            <input class="app-input" [(ngModel)]="question.prompt" [ngModelOptions]="{ standalone: true }" placeholder="Question prompt" />
            <select class="app-input" [(ngModel)]="question.questionType" [ngModelOptions]="{ standalone: true }">
              <option value="multiple_choice">Multiple choice</option>
              <option value="essay">Essay</option>
            </select>
            <input type="number" min="1" max="100" class="app-input" [(ngModel)]="question.points" [ngModelOptions]="{ standalone: true }" placeholder="Points" />

            @if (question.questionType === 'multiple_choice') {
<div class="grid gap-3 md:grid-cols-2">
              @for (option of question.options; track option; let optionIndex = $index) {
<label class="grid gap-2">
                <span class="page-toolbar-meta">Option {{ optionIndex + 1 }}</span>
                <div class="flex gap-2">
                  <input class="app-input" [(ngModel)]="question.options[optionIndex]" [ngModelOptions]="{ standalone: true }" placeholder="Choice" />
                  @if (question.options.length > 2) {
<button type="button" class="btn-secondary" (click)="removeOption(questionIndex, optionIndex)">Remove</button>
}
                </div>
              </label>
}
              <select class="app-input" [(ngModel)]="question.correctOption" [ngModelOptions]="{ standalone: true }">
                @for (option of question.options; track option; let optionIndex = $index) {
<option [ngValue]="optionIndex">Correct option {{ optionIndex + 1 }}</option>
}
              </select>
              <button type="button" class="btn-secondary" (click)="addOption(questionIndex)">Add Option</button>
            </div>
}

            @if (question.questionType === 'essay') {
<input class="app-input" [(ngModel)]="question.expectedAnswer" [ngModelOptions]="{ standalone: true }" placeholder="Expected answer / marking note" />
}
          </div>
        </article>
}

        <div class="flex gap-3">
          <button type="button" class="btn-secondary" (click)="addQuestion()">Add Blank Question</button>
        </div>
      </div>
    </section>

    @if (quizzes.length) {
<section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr class="text-left text-gray-500"><th>Quiz</th><th>Questions</th><th>Attempts</th><th>Status</th></tr></thead>
        <tbody>
          @for (quiz of quizzes; track quiz) {
<tr class="border-t">
            <td class="py-2">
              <div class="font-medium">{{ quiz.title }}</div>
              <div class="page-toolbar-meta">{{ quiz.description || 'No description' }}</div>
            </td>
            <td>{{ quiz.questions.length }}</td>
            <td>{{ quiz.attempt_limit }}</td>
            <td>{{ quiz.available_from || 'Open now' }} to {{ quiz.due_date || 'No closing date' }}</td>
          </tr>
}
        </tbody>
      </table>
    </section>
}

    @if (attempts.length) {
<section class="app-card app-table-wrap mt-4">
      <h3 class="font-semibold mb-4">Attempts</h3>
      <table class="app-table">
        <thead><tr class="text-left text-gray-500"><th>Quiz</th><th>Student</th><th>Attempt</th><th>Status</th><th>Score</th><th></th></tr></thead>
        <tbody>
          @for (attempt of attempts; track attempt) {
<tr class="border-t">
            <td class="py-2">{{ quizTitle(attempt.quiz_id) }}</td>
            <td>{{ studentCode(attempt.student_id) }}</td>
            <td>{{ attempt.attempt_number }}</td>
            <td class="capitalize">{{ attempt.status.replace('_', ' ') }}</td>
            <td>{{ attempt.score }} / {{ attempt.max_score }}</td>
            <td><button type="button" class="btn-secondary" (click)="openReview(attempt)">Review</button></td>
          </tr>
}
        </tbody>
      </table>
    </section>
}

    @if (activeAttempt && activeQuiz) {
<section class="app-card mt-4">
      <div class="flex items-center justify-between gap-3">
        <div>
          <h3 class="font-semibold">Review {{ activeQuiz.title }}</h3>
          <p class="page-toolbar-meta">{{ studentCode(activeAttempt.student_id) }} · Attempt {{ activeAttempt.attempt_number }}</p>
        </div>
        <div class="page-toolbar-meta">Status {{ activeAttempt.status.replace('_', ' ') }}</div>
      </div>

      @for (question of activeQuiz.questions; track question; let questionIndex = $index) {
<article class="mt-4 rounded-3xl border border-black/10 p-4">
        <h4 class="font-medium">{{ questionIndex + 1 }}. {{ question.prompt }}</h4>
        <p class="page-toolbar-meta mt-1">{{ question.points }} point(s) · {{ question.question_type.replace('_', ' ') }}</p>
        <div class="mt-3">
          @if (question.question_type === 'multiple_choice') {

            <p>Answer: {{ mcqAnswerLabel(question, activeAttempt) }}</p>
            <p class="page-toolbar-meta mt-1">Auto score {{ answerFor(question.id)?.auto_score || 0 }}</p>
          
}
@else {

            <p class="page-toolbar-meta">Student response</p>
            <p class="mt-2">{{ answerFor(question.id)?.response_text || 'No response submitted.' }}</p>
            <div class="mt-3 grid gap-3 md:grid-cols-2">
              <input type="number" min="0" [max]="question.points" class="app-input" [(ngModel)]="reviewScores[question.id]" [ngModelOptions]="{ standalone: true }" placeholder="Manual score" />
              <input class="app-input" [(ngModel)]="reviewComments[question.id]" [ngModelOptions]="{ standalone: true }" placeholder="Review comment" />
            </div>
          
}
          
        </div>
      </article>
}

      <div class="mt-4 flex gap-3">
        <input class="app-input" [(ngModel)]="reviewFeedback" [ngModelOptions]="{ standalone: true }" placeholder="Overall feedback" />
        <button type="button" class="btn-primary" (click)="submitReview()">Save Review</button>
      </div>
    </section>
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
  private readonly fb = inject(FormBuilder);

  teacherId = '';
  classSubjects: ClassSubjectRow[] = [];
  classes: ClassRow[] = [];
  subjects: SubjectRow[] = [];
  students: StudentSummaryRow[] = [];
  quizzes: QuizRow[] = [];
  attempts: QuizAttemptRow[] = [];
  bankQuestions: QuizBankQuestionRow[] = [];
  questions: QuizDraftQuestion[] = [this.createDraftQuestion()];
  activeAttempt: QuizAttemptRow | null = null;
  activeQuiz: QuizRow | null = null;
  reviewScores: Record<string, number> = {};
  reviewComments: Record<string, string> = {};
  reviewFeedback = '';
  error = '';
  success = '';
  loading = false;

  readonly form = this.fb.group({
    class_subject_id: ['', [Validators.required]],
    title: ['', [Validators.required]],
    description: [''],
    available_from: [''],
    due_date: [''],
    time_limit_minutes: [null as number | null],
    attempt_limit: [1, [Validators.required]]
  });

  readonly bankForm = this.fb.group({
    class_subject_id: [''],
    prompt: ['', [Validators.required]],
    question_type: ['multiple_choice' as 'multiple_choice' | 'essay', [Validators.required]],
    option_a: [''],
    option_b: [''],
    expected_answer: [''],
    correct_option: [0],
    default_points: [1, [Validators.required]]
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
      this.classSubjects = classSubjects;
      this.classes = classes;
      this.subjects = subjects;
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

  createDraftQuestion(): QuizDraftQuestion {
    return {
      prompt: '',
      questionType: 'multiple_choice',
      options: ['', ''],
      correctOption: 0,
      points: 1,
      expectedAnswer: '',
      bankQuestionId: null
    };
  }

  addQuestion(): void {
    this.questions = [...this.questions, this.createDraftQuestion()];
  }

  addBankQuestion(id: string): void {
    const bankQuestion = this.bankQuestions.find((row) => row.id === id);
    if (!bankQuestion) {
      return;
    }

    this.questions = [
      ...this.questions,
      {
        prompt: bankQuestion.prompt,
        questionType: bankQuestion.question_type,
        options: bankQuestion.question_type === 'multiple_choice' ? [...bankQuestion.options] : ['', ''],
        correctOption: 0,
        points: bankQuestion.default_points,
        expectedAnswer: '',
        bankQuestionId: bankQuestion.id
      }
    ];
  }

  removeQuestion(index: number): void {
    this.questions = this.questions.filter((_, questionIndex) => questionIndex !== index);
  }

  addOption(questionIndex: number): void {
    this.questions[questionIndex]?.options.push('');
  }

  removeOption(questionIndex: number, optionIndex: number): void {
    const question = this.questions[questionIndex];
    if (!question || question.options.length <= 2) {
      return;
    }

    question.options.splice(optionIndex, 1);
    if (question.correctOption >= question.options.length) {
      question.correctOption = question.options.length - 1;
    }
  }

  async saveBankQuestion(): Promise<void> {
    if (this.bankForm.invalid) {
      return;
    }

    try {
      const payload = this.bankForm.getRawValue();
      await this.quizzesApi.createBankQuestion({
        class_subject_id: (payload.class_subject_id || null) as string | null,
        prompt: payload.prompt as string,
        question_type: payload.question_type as 'multiple_choice' | 'essay',
        options: payload.question_type === 'multiple_choice' ? [payload.option_a || '', payload.option_b || ''] : [],
        correct_option: payload.question_type === 'multiple_choice' ? Number(payload.correct_option || 0) : null,
        expected_answer: payload.question_type === 'essay' ? (payload.expected_answer || null) as string | null : null,
        default_points: Number(payload.default_points || 1)
      });
      this.bankForm.reset({ class_subject_id: '', prompt: '', question_type: 'multiple_choice', option_a: '', option_b: '', expected_answer: '', correct_option: 0, default_points: 1 });
      await this.load();
      this.success = 'Question bank entry saved.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to save question bank entry';
    }
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      return;
    }

    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const payload = this.form.getRawValue();
      await this.quizzesApi.create({
        class_subject_id: payload.class_subject_id as string,
        title: payload.title as string,
        description: (payload.description || null) as string | null,
        available_from: (payload.available_from || null) as string | null,
        due_date: (payload.due_date || null) as string | null,
        time_limit_minutes: payload.time_limit_minutes,
        attempt_limit: Number(payload.attempt_limit || 1),
        questions: this.questions.map((question, index) => ({
          prompt: question.prompt,
          question_type: question.questionType,
          options: question.questionType === 'multiple_choice' ? question.options : [],
          correct_option: question.questionType === 'multiple_choice' ? question.correctOption : null,
          expected_answer: question.questionType === 'essay' ? question.expectedAnswer : null,
          points: question.points,
          bank_question_id: question.bankQuestionId,
          sort_order: index + 1
        })) as Partial<QuizQuestionRow>[]
      });
      this.form.reset({ class_subject_id: '', title: '', description: '', available_from: '', due_date: '', time_limit_minutes: null, attempt_limit: 1 });
      this.questions = [this.createDraftQuestion()];
      await this.load();
      this.success = 'Quiz published.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to publish quiz';
    } finally {
      this.loading = false;
    }
  }

  openReview(attempt: QuizAttemptRow): void {
    this.activeAttempt = attempt;
    this.activeQuiz = this.quizzes.find((quiz) => quiz.id === attempt.quiz_id) || null;
    this.reviewScores = {};
    this.reviewComments = {};
    this.reviewFeedback = attempt.feedback || '';

    for (const answer of attempt.answers || []) {
      if (answer.manual_score !== undefined) {
        this.reviewScores[answer.question_id] = Number(answer.manual_score || 0);
      }
      if (answer.review_comment) {
        this.reviewComments[answer.question_id] = answer.review_comment;
      }
    }
  }

  answerFor(questionId: string) {
    return this.activeAttempt?.answers.find((answer) => answer.question_id === questionId);
  }

  mcqAnswerLabel(question: QuizQuestionRow, attempt: QuizAttemptRow): string {
    const answer = attempt.answers.find((row) => row.question_id === question.id);
    const selectedOption = Number(answer?.selected_option ?? -1);
    return question.options[selectedOption] || 'No option selected';
  }

  async submitReview(): Promise<void> {
    if (!this.activeAttempt || !this.activeQuiz) {
      return;
    }

    try {
      await this.quizzesApi.reviewAttempt(this.activeAttempt.id, {
        reviews: this.activeQuiz.questions
          .filter((question) => question.question_type === 'essay')
          .map((question) => ({
            question_id: question.id,
            manual_score: Number(this.reviewScores[question.id] || 0),
            review_comment: this.reviewComments[question.id] || null
          })),
        feedback: this.reviewFeedback || null
      });
      await this.load();
      this.success = 'Quiz review saved.';
      this.activeAttempt = null;
      this.activeQuiz = null;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to review quiz';
    }
  }

  className(id: string): string {
    return this.classes.find((row) => row.id === id)?.class_name || id;
  }

  subjectName(id: string): string {
    return this.subjects.find((row) => row.id === id)?.subject_name || id;
  }

  studentCode(id: string): string {
    return this.students.find((row) => row.id === id)?.student_code || id;
  }

  quizTitle(id: string): string {
    return this.quizzes.find((row) => row.id === id)?.title || id;
  }
}
