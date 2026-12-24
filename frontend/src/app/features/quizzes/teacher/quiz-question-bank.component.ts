import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ClassSubjectOption } from '../../class-subjects/data/class-subjects.types';
import { QuizBankQuestionPayload, QuizBankQuestionRow } from '../data/quizzes.types';

@Component({
  selector: 'app-quiz-question-bank',
  standalone: true,
  imports: [ReactiveFormsModule],
  host: { class: 'block' },
  template: `
    <section class="app-card mt-4">
      <h3 class="section-title">Question bank</h3>
      <form [formGroup]="form" (ngSubmit)="submit()" class="mt-4 grid gap-4 md:grid-cols-3">
        <label class="field">
          <span>Class and subject (optional)</span>
          <select formControlName="class_subject_id" class="app-input">
            <option value="">None</option>
            @for (cs of classSubjects; track cs) {
<option [value]="cs.id">{{ cs.label }}</option>
}
          </select>
        </label>
        <label class="field">
          <span>Question</span>
          <input formControlName="prompt" class="app-input" />
        </label>
        <label class="field">
          <span>Type</span>
          <select formControlName="question_type" class="app-input">
            <option value="multiple_choice">Multiple choice</option>
            <option value="essay">Essay</option>
          </select>
        </label>
        @if (form.controls.question_type.value === 'multiple_choice') {
        <label class="field">
          <span>Option A</span>
          <input formControlName="option_a" class="app-input" />
        </label>
        <label class="field">
          <span>Option B</span>
          <input formControlName="option_b" class="app-input" />
        </label>
        <label class="field">
          <span>Correct answer</span>
          <select formControlName="correct_option" class="app-input">
            <option [ngValue]="0">Option A</option>
            <option [ngValue]="1">Option B</option>
          </select>
        </label>
        } @else {
        <label class="field">
          <span>Expected answer</span>
          <input formControlName="expected_answer" class="app-input" />
        </label>
        }
        <label class="field">
          <span>Points</span>
          <input type="number" formControlName="default_points" min="1" max="100" class="app-input" />
        </label>
        <div class="md:col-span-3 flex justify-end">
          <button class="btn-secondary" [disabled]="form.invalid || loading">Save to bank</button>
        </div>
      </form>

      @if (bankQuestions.length) {
<div class="mt-4 grid gap-3">
        @for (bankQuestion of bankQuestions; track bankQuestion) {
<button type="button" class="app-panel text-left" (click)="pick.emit(bankQuestion)">
          <div class="flex items-center justify-between gap-3">
            <span class="font-medium">{{ bankQuestion.prompt }}</span>
            <span class="page-toolbar-meta capitalize">{{ bankQuestion.question_type.replace('_', ' ') }}</span>
          </div>
          <div class="page-toolbar-meta mt-1">{{ bankQuestion.default_points }} points</div>
        </button>
}
      </div>
}
    </section>
  `
})
export class QuizQuestionBankComponent {
  private readonly fb = inject(FormBuilder);

  @Input() classSubjects: ClassSubjectOption[] = [];
  @Input() bankQuestions: QuizBankQuestionRow[] = [];
  @Input() loading = false;
  @Output() save = new EventEmitter<QuizBankQuestionPayload>();
  @Output() pick = new EventEmitter<QuizBankQuestionRow>();

  readonly form = this.fb.group({
    class_subject_id: [''],
    prompt: ['', [Validators.required]],
    question_type: ['multiple_choice' as 'multiple_choice' | 'essay', [Validators.required]],
    option_a: [''],
    option_b: [''],
    expected_answer: [''],
    correct_option: [0],
    default_points: [1, [Validators.required]]
  });

  submit(): void {
    if (this.form.invalid) {
      return;
    }

    const payload = this.form.getRawValue();
    this.save.emit({
      class_subject_id: (payload.class_subject_id || null) as string | null,
      prompt: payload.prompt as string,
      question_type: payload.question_type as 'multiple_choice' | 'essay',
      options: payload.question_type === 'multiple_choice' ? [payload.option_a || '', payload.option_b || ''] : [],
      correct_option: payload.question_type === 'multiple_choice' ? Number(payload.correct_option || 0) : null,
      expected_answer: payload.question_type === 'essay' ? (payload.expected_answer || null) as string | null : null,
      default_points: Number(payload.default_points || 1)
    });
  }

  reset(): void {
    this.form.reset({ class_subject_id: '', prompt: '', question_type: 'multiple_choice', option_a: '', option_b: '', expected_answer: '', correct_option: 0, default_points: 1 });
  }
}
