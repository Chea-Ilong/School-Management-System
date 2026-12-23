import crypto from 'crypto';
import { createHttpError } from '../../shared/utils/httpError.js';

export const QUIZ_QUESTION_TYPES = ['multiple_choice', 'essay'];

const toTrimmedString = (value) => String(value ?? '').trim();
const toNumberOrNull = (value) => (value === undefined || value === null || value === '' ? null : Number(value));

export const normalizeQuizQuestion = (question = {}, index = 0, bankQuestion = null) => {
  const questionType = question.question_type || bankQuestion?.question_type || 'multiple_choice';
  const prompt = toTrimmedString(question.prompt ?? bankQuestion?.prompt);
  const optionsSource = question.options ?? bankQuestion?.options ?? [];
  const options = questionType === 'multiple_choice' ? optionsSource.map((option) => toTrimmedString(option)).filter(Boolean) : [];
  const correctOption = questionType === 'multiple_choice'
    ? toNumberOrNull(question.correct_option ?? bankQuestion?.correct_option)
    : null;
  const expectedAnswer = questionType === 'essay'
    ? toTrimmedString(question.expected_answer ?? bankQuestion?.expected_answer) || null
    : null;
  const points = Number(question.points ?? question.default_points ?? bankQuestion?.default_points ?? 1);

  return {
    id: question.id || crypto.randomUUID(),
    bank_question_id: question.bank_question_id || bankQuestion?.id || null,
    prompt,
    question_type: questionType,
    options,
    correct_option: correctOption,
    expected_answer: expectedAnswer,
    points,
    sort_order: Number(question.sort_order || index + 1)
  };
};

export const sanitizeQuizForStudent = (quiz) => ({
  ...quiz,
  questions: (quiz.questions || []).map(({ correct_option, expected_answer, ...question }) => question)
});

export const sanitizeQuizBankQuestion = ({ correct_option, expected_answer, ...row }) => row;

// Scoring fields are never read from the submitted answer: a student POSTs this
// payload, and any auto_score/manual_score/review_comment it carried would be
// persisted and later summed into the attempt's authoritative total.
const normalizeSubmittedAnswer = (question) => ({
  question_id: question.id,
  question_type: question.question_type,
  selected_option: null,
  response_text: null,
  auto_score: 0,
  manual_score: 0,
  review_comment: null
});

const withSubmittedResponse = (question, answer = {}) => ({
  ...normalizeSubmittedAnswer(question),
  selected_option: question.question_type === 'multiple_choice' ? toNumberOrNull(answer.selected_option) : null,
  response_text: question.question_type === 'essay' ? toTrimmedString(answer.response_text || '') : null
});

export const scoreQuizAttempt = (questions = [], answers = []) => {
  const answerByQuestion = new Map((answers || []).map((answer) => [answer.question_id, answer]));
  let autoScore = 0;
  let maxScore = 0;
  let manualRequired = false;

  const normalizedAnswers = questions.map((question) => {
    const normalized = withSubmittedResponse(question, answerByQuestion.get(question.id));
    const points = Number(question.points || 1);
    maxScore += points;

    if (question.question_type === 'essay') {
      manualRequired = true;
      return normalized;
    }

    if (normalized.selected_option === Number(question.correct_option)) {
      normalized.auto_score = points;
      autoScore += points;
    }

    return normalized;
  });

  return {
    answers: normalizedAnswers,
    autoScore,
    manualScore: 0,
    totalScore: autoScore,
    maxScore,
    status: manualRequired ? 'needs_grading' : 'graded'
  };
};

export const applyManualReview = (questions = [], answers = [], reviews = []) => {
  const reviewByQuestion = new Map((reviews || []).map((review) => [review.question_id, review]));
  let autoScore = 0;
  let manualScore = 0;
  let maxScore = 0;

  const updatedAnswers = questions.map((question) => {
    const existing = answers.find((answer) => answer.question_id === question.id) || normalizeSubmittedAnswer(question);
    const points = Number(question.points || 1);
    maxScore += points;

    // Clamped rather than trusted, so an attempt row poisoned before the submit-time
    // fix cannot still inflate the total on review.
    const storedAutoScore = Number(existing.auto_score || 0);
    autoScore += Number.isFinite(storedAutoScore) ? Math.min(Math.max(storedAutoScore, 0), points) : 0;

    if (question.question_type !== 'essay') {
      return {
        ...existing,
        manual_score: 0,
        review_comment: existing.review_comment || null
      };
    }

    const review = reviewByQuestion.get(question.id) || {};
    const nextManualScore = review.manual_score === undefined ? Number(existing.manual_score || 0) : Number(review.manual_score);
    if (!Number.isFinite(nextManualScore) || nextManualScore < 0 || nextManualScore > points) {
      throw createHttpError(400, `Manual score for question ${question.id} must be between 0 and ${points}`);
    }

    manualScore += nextManualScore;

    return {
      ...existing,
      manual_score: nextManualScore,
      review_comment: review.review_comment !== undefined ? toTrimmedString(review.review_comment) || null : existing.review_comment || null
    };
  });

  return {
    answers: updatedAnswers,
    autoScore,
    manualScore,
    totalScore: autoScore + manualScore,
    maxScore,
    status: 'graded'
  };
};
