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
          <h3 class="font-semibold">Review {{ quiz.title }}</h3>
          <p class="page-toolbar-meta">{{ studentCode }} · Attempt {{ attempt.attempt_number }}</p>
        </div>
        <div class="page-toolbar-meta">Status {{ attempt.status.replace('_', ' ') }}</div>
      </div>

      @for (question of quiz.questions; track question; let questionIndex = $index) {
<article class="mt-4 rounded-3xl border border-black/10 p-4">
        <h4 class="font-medium">{{ questionIndex + 1 }}. {{ question.prompt }}</h4>
        <p class="page-toolbar-meta mt-1">{{ question.points }} point(s) · {{ question.question_type.replace('_', ' ') }}</p>
        <div class="mt-3">
          @if (question.question_type === 'multiple_choice') {

            <p>Answer: {{ mcqAnswerLabel(question) }}</p>
            <p class="page-toolbar-meta mt-1">Auto score {{ answerFor(question.id)?.auto_score || 0 }}</p>
          
}
@else {

            <p class="page-toolbar-meta">Student response</p>
            <p class="mt-2">{{ answerFor(question.id)?.response_text || 'No response submitted.' }}</p>
            <div class="mt-3 grid gap-3 md:grid-cols-2">
              <input type="number" min="0" [max]="question.points" class="app-input" [(ngModel)]="scores[question.id]" [ngModelOptions]="{ standalone: true }" placeholder="Manual score" />
              <input class="app-input" [(ngModel)]="comments[question.id]" [ngModelOptions]="{ standalone: true }" placeholder="Review comment" />
            </div>
          
}
          
        </div>
      </article>
}

      <div class="mt-4 flex gap-3">
        <input class="app-input" [(ngModel)]="feedback" [ngModelOptions]="{ standalone: true }" placeholder="Overall feedback" />
        <button type="button" class="btn-primary" (click)="submit()">Save Review</button>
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
