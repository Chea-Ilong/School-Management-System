import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ClassSubjectOption } from '../../class-subjects/data/class-subjects.types';
import { QuizBankQuestionRow, QuizCreatePayload, QuizQuestionRow } from '../data/quizzes.types';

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
  selector: 'app-quiz-builder',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule],
  host: { class: 'block' },
  template: `
    <section class="app-card mt-4">
      <h3 class="section-title">Publish quiz</h3>
      <form id="quiz-form" [formGroup]="form" (ngSubmit)="submit()" class="mt-4 grid gap-4 md:grid-cols-3">
        <label class="field">
          <span>Class and subject</span>
          <select formControlName="class_subject_id" class="app-input">
            <option value="">Choose a class and subject</option>
            @for (cs of classSubjects; track cs) {
<option [value]="cs.id">{{ cs.label }}</option>
}
          </select>
        </label>
        <label class="field">
          <span>Title</span>
          <input formControlName="title" class="app-input" />
        </label>
        <label class="field">
          <span>Description</span>
          <input formControlName="description" class="app-input" />
        </label>
        <label class="field">
          <span>Opens</span>
          <input type="datetime-local" formControlName="available_from" class="app-input" />
        </label>
        <label class="field">
          <span>Due</span>
          <input type="datetime-local" formControlName="due_date" class="app-input" />
        </label>
        <label class="field">
          <span>Time limit in minutes</span>
          <input type="number" min="1" max="600" formControlName="time_limit_minutes" class="app-input" />
        </label>
        <label class="field">
          <span>Attempts allowed</span>
          <input type="number" min="1" max="20" formControlName="attempt_limit" class="app-input" />
        </label>
      </form>

      <div class="mt-4 grid gap-4">
        @for (question of questions; track question; let questionIndex = $index) {
<article class="app-panel">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h4 class="font-semibold">Question {{ questionIndex + 1 }}</h4>
            @if (questions.length > 1) {
<button type="button" class="btn-secondary" (click)="removeQuestion(questionIndex)">Remove</button>
}
          </div>

          <div class="mt-3 grid gap-3">
            <label class="field">
              <span>Question</span>
              <input class="app-input" [(ngModel)]="question.prompt" [ngModelOptions]="{ standalone: true }" />
            </label>
            <div class="grid gap-3 md:grid-cols-2">
              <label class="field">
                <span>Type</span>
                <select class="app-input" [(ngModel)]="question.questionType" [ngModelOptions]="{ standalone: true }">
                  <option value="multiple_choice">Multiple choice</option>
                  <option value="essay">Essay</option>
                </select>
              </label>
              <label class="field">
                <span>Points</span>
                <input type="number" min="1" max="100" class="app-input" [(ngModel)]="question.points" [ngModelOptions]="{ standalone: true }" />
              </label>
            </div>

            @if (question.questionType === 'multiple_choice') {
<div class="grid gap-4 md:grid-cols-2">
              @for (option of question.options; track $index; let optionIndex = $index) {
<label class="field">
                <span>Option {{ optionIndex + 1 }}</span>
                <div class="flex gap-2">
                  <input class="app-input" [(ngModel)]="question.options[optionIndex]" [ngModelOptions]="{ standalone: true }" />
                  @if (question.options.length > 2) {
<button type="button" class="btn-secondary" (click)="removeOption(questionIndex, optionIndex)">Remove</button>
}
                </div>
              </label>
}
              <label class="field">
                <span>Correct answer</span>
                <select class="app-input" [(ngModel)]="question.correctOption" [ngModelOptions]="{ standalone: true }">
                @for (option of question.options; track $index; let optionIndex = $index) {
<option [ngValue]="optionIndex">Option {{ optionIndex + 1 }}</option>
}
                </select>
              </label>
              <button type="button" class="btn-secondary self-end justify-self-start" (click)="addOption(questionIndex)">Add option</button>
            </div>
}

            @if (question.questionType === 'essay') {
<label class="field">
              <span>Expected answer or marking note</span>
              <input class="app-input" [(ngModel)]="question.expectedAnswer" [ngModelOptions]="{ standalone: true }" />
            </label>
}
          </div>
        </article>
}

        <div class="flex flex-wrap justify-between gap-3">
          <button type="button" class="btn-secondary" (click)="addQuestion()">Add blank question</button>
          <button type="submit" form="quiz-form" class="btn-primary" [disabled]="form.invalid || loading">Publish quiz</button>
        </div>
      </div>
    </section>
  `
})
export class QuizBuilderComponent {
  private readonly fb = inject(FormBuilder);

  @Input() classSubjects: ClassSubjectOption[] = [];
  @Input() loading = false;
  @Output() publish = new EventEmitter<QuizCreatePayload>();

  questions: QuizDraftQuestion[] = [this.createDraftQuestion()];

  readonly form = this.fb.group({
    class_subject_id: ['', [Validators.required]],
    title: ['', [Validators.required]],
    description: [''],
    available_from: [''],
    due_date: [''],
    time_limit_minutes: [null as number | null],
    attempt_limit: [1, [Validators.required]]
  });

  addQuestion(): void {
    this.questions = [...this.questions, this.createDraftQuestion()];
  }

  addBankQuestion(bankQuestion: QuizBankQuestionRow): void {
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

  submit(): void {
    if (this.form.invalid) {
      return;
    }

    const payload = this.form.getRawValue();
    this.publish.emit({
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
  }

  reset(): void {
    this.form.reset({ class_subject_id: '', title: '', description: '', available_from: '', due_date: '', time_limit_minutes: null, attempt_limit: 1 });
    this.questions = [this.createDraftQuestion()];
  }

  private createDraftQuestion(): QuizDraftQuestion {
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
}
