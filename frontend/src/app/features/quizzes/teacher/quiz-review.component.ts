import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { QuizAttemptAnswerRow, QuizAttemptRow, QuizQuestionRow, QuizReviewPayload, QuizRow } from '../data/quizzes.types';

@Component({
  selector: 'app-quiz-review',
  standalone: true,
  imports: [FormsModule],
  host: { class: 'block' },
  template: `
<section class="app-card mt-4">
      <div class="flex items-center justify-between gap-3">
        <div>
          <h3 class="section-title">Review {{ quiz.title }}</h3>
          <p class="page-toolbar-meta">{{ studentCode }} · Attempt {{ attempt.attempt_number }}</p>
        </div>
        <span class="status" [attr.data-status]="attempt.status">{{ attempt.status.replace('_', ' ') }}</span>
      </div>

      @for (question of quiz.questions; track question; let questionIndex = $index) {
<article class="mt-4 app-panel">
        <h4 class="font-medium">{{ questionIndex + 1 }}. {{ question.prompt }}</h4>
        <p class="page-toolbar-meta mt-1">{{ question.points }} points · {{ question.question_type.replace('_', ' ') }}</p>
        <div class="mt-3">
          @if (question.question_type === 'multiple_choice') {

            <p>Answer: {{ mcqAnswerLabel(question) }}</p>
            <p class="page-toolbar-meta mt-1">Auto score {{ answerFor(question.id)?.auto_score || 0 }}</p>

}
@else {

            <p class="page-toolbar-meta">Student response</p>
            <p class="mt-2">{{ answerFor(question.id)?.response_text || 'No response submitted' }}</p>
            <div class="mt-3 grid gap-3 md:grid-cols-2">
              <label class="field">
                <span>Score</span>
                <input type="number" min="0" [max]="question.points" class="app-input" [(ngModel)]="scores[question.id]" [ngModelOptions]="{ standalone: true }" />
              </label>
              <label class="field">
                <span>Comment</span>
                <input class="app-input" [(ngModel)]="comments[question.id]" [ngModelOptions]="{ standalone: true }" />
              </label>
            </div>

}

        </div>
      </article>
}

      <div class="mt-4 flex items-end gap-3">
        <label class="field flex-1">
          <span>Overall feedback</span>
          <input class="app-input" [(ngModel)]="feedback" [ngModelOptions]="{ standalone: true }" />
        </label>
        <button type="button" class="btn-primary" (click)="submit()">Save review</button>
      </div>
    </section>
  `
})
export class QuizReviewComponent implements OnChanges {
  @Input({ required: true }) attempt!: QuizAttemptRow;
  @Input({ required: true }) quiz!: QuizRow;
  @Input() studentCode = '';
  @Output() save = new EventEmitter<QuizReviewPayload>();

  scores: Record<string, number> = {};
  comments: Record<string, string> = {};
  feedback = '';

  ngOnChanges(): void {
    this.scores = {};
    this.comments = {};
    this.feedback = this.attempt.feedback || '';

    for (const answer of this.attempt.answers || []) {
      if (answer.manual_score !== undefined) {
        this.scores[answer.question_id] = Number(answer.manual_score || 0);
      }
      if (answer.review_comment) {
        this.comments[answer.question_id] = answer.review_comment;
      }
    }
  }

  answerFor(questionId: string): QuizAttemptAnswerRow | undefined {
    return this.attempt.answers.find((answer) => answer.question_id === questionId);
  }

  mcqAnswerLabel(question: QuizQuestionRow): string {
    const selectedOption = Number(this.answerFor(question.id)?.selected_option ?? -1);
    return question.options[selectedOption] || 'No option selected';
  }

  submit(): void {
    this.save.emit({
      reviews: this.quiz.questions
        .filter((question) => question.question_type === 'essay')
        .map((question) => ({
          question_id: question.id,
          manual_score: Number(this.scores[question.id] || 0),
          review_comment: this.comments[question.id] || null
        })),
      feedback: this.feedback || null
    });
  }
}
