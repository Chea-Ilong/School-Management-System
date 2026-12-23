import { Injectable } from '@angular/core';
import { TTL_SHORT } from '../../../core/services/api-response';
import { FeatureApi } from '../../../core/services/feature-api';
import {
  ChildQuiz,
  QuizAttemptRow,
  QuizBankQuestionPayload,
  QuizBankQuestionRow,
  QuizCreatePayload,
  QuizReviewPayload,
  QuizRow,
  StudentQuizAttemptAnswerRow,
  StudentQuizAttemptRow,
  StudentQuizRow
} from './quizzes.types';

@Injectable({ providedIn: 'root' })
export class QuizzesApi extends FeatureApi {
  list(): Promise<QuizRow[]> {
    return this.get('/quizzes', TTL_SHORT);
  }

  listForCurrentStudent(): Promise<StudentQuizRow[]> {
    return this.get('/quizzes', TTL_SHORT);
  }

  listForChild(studentId: string): Promise<ChildQuiz[]> {
    return this.get(`/parents/students/${studentId}/quizzes`);
  }

  create(payload: QuizCreatePayload): Promise<QuizRow> {
    return this.post('/quizzes', payload);
  }

  listAttempts(): Promise<QuizAttemptRow[]> {
    return this.get('/quiz-attempts', TTL_SHORT);
  }

  listOwnAttempts(): Promise<StudentQuizAttemptRow[]> {
    return this.get('/quiz-attempts', TTL_SHORT);
  }

  submitAttempt(quizId: string, answers: StudentQuizAttemptAnswerRow[]): Promise<StudentQuizAttemptRow> {
    return this.post(`/quizzes/${quizId}/attempts`, { answers });
  }

  reviewAttempt(id: string, payload: QuizReviewPayload): Promise<QuizAttemptRow> {
    return this.put(`/quiz-attempts/${id}/review`, payload);
  }

  listBankQuestions(): Promise<QuizBankQuestionRow[]> {
    return this.get('/quiz-bank', TTL_SHORT);
  }

  createBankQuestion(payload: QuizBankQuestionPayload): Promise<QuizBankQuestionRow> {
    return this.post('/quiz-bank', payload);
  }
}
