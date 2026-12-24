import { ADMIN, STAFF, genericId } from '../../shared/docs/schemaFields.js';

const queryFilter = (name, format, description) => ({
  name,
  in: 'query',
  required: false,
  schema: { type: 'string', format },
  description
});

const dateRange = [
  queryFilter('start_date', 'date', 'First day to include.'),
  queryFilter('end_date', 'date', 'Last day to include.')
];

const filters = [
  queryFilter('class_id', 'uuid', 'Only this class.'),
  queryFilter('subject_id', 'uuid', 'Only this subject.'),
  ...dateRange
];

const countField = { type: 'integer', minimum: 0 };
const rateField = { type: 'number', format: 'float', minimum: 0, maximum: 100, description: 'Percentage.' };

export default {
  examples: {
    AttendanceTrends: { '2026-03-30': { present: 27, absent: 2, late: 1 }, '2026-03-31': { present: 28, absent: 1, late: 1 } },
    GradeDistribution: { A: 12, B: 18, C: 9, D: 3, F: 1 },
    MonthlyTotals: { '2026-01': 45, '2026-02': 51 },
    AssignmentCompletion: { assigned: 20, submitted: 17, completion_rate: 85 },
    QuizPerformance: { avg_score: 72.5, attempts: 48, pass_rate: 87.5 },
    TopStudent: {
      student_id: '22222222-2222-4222-8222-222222222222',
      student_code: 'STU-1001',
      full_name: 'Sam Lee',
      avg_score: 94.25,
      graded_items: 8
    },
    AttendanceSummary: {
      today_attendance_rate: 93.33,
      weekly_attendance_rate: 91.2,
      overall_attendance_rate: 92.05,
      records_today: 30,
      records_week: 150
    }
  },
  tagDescriptions: {
    Analytics: 'Totals and trends for the dashboards.'
  },
  operations: {
    'GET /api/analytics/attendance-trends': {
      summary: 'Count attendance by day',
      notes: 'Keyed by date. Excused days are not counted.',
      roles: STAFF,
      scope: 'Teachers only see figures for the classes they teach.',
      query: filters,
      returns: 'AttendanceTrends'
    },
    'GET /api/analytics/grade-distributions': {
      summary: 'Count grades by letter',
      notes: 'A is 90 and up, B 80, C 70, D 60, F below that.',
      roles: STAFF,
      scope: 'Teachers only see figures for the classes they teach.',
      query: filters,
      returns: 'GradeDistribution'
    },
    'GET /api/analytics/monthly-revenue': {
      summary: 'Total completed payments by month',
      notes: 'Keyed by month. Payments still pending are not counted.',
      roles: ADMIN,
      query: dateRange,
      returns: 'MonthlyTotals'
    },
    'GET /api/analytics/enrollment-trends': {
      summary: 'Count new enrollments by month',
      notes: 'Keyed by month.',
      roles: STAFF,
      scope: 'Teachers only see figures for the classes they teach.',
      query: filters,
      returns: 'MonthlyTotals'
    },
    'GET /api/analytics/assignment-completion': {
      summary: 'Get the assignment completion rate',
      notes: 'An assignment counts as submitted once any student has submitted it.',
      roles: STAFF,
      scope: 'Teachers only see figures for the classes they teach.',
      query: filters,
      returns: 'AssignmentCompletion'
    },
    'GET /api/analytics/quiz-performance': {
      summary: 'Get average quiz results',
      notes: 'Each attempt counts as a percentage of its maximum score. A pass is 50% or more.',
      roles: STAFF,
      scope: 'Teachers only see figures for the classes they teach.',
      query: filters,
      returns: 'QuizPerformance'
    },
    'GET /api/analytics/top-performing-students': {
      summary: 'List the ten students with the highest average grade',
      roles: STAFF,
      scope: 'Teachers only see figures for the classes they teach.',
      query: filters,
      list: 'array',
      returns: 'TopStudent'
    },
    'GET /api/analytics/attendance-summary': {
      summary: 'Get attendance rates for today, this week and overall',
      notes: 'Only `present` counts towards a rate. The week is the last seven days.',
      roles: STAFF,
      scope: 'Teachers only see figures for the classes they teach.',
      query: filters,
      returns: 'AttendanceSummary'
    }
  },
  schemas: {
    AttendanceTrends: {
      type: 'object',
      description: 'One entry per date (`YYYY-MM-DD`).',
      additionalProperties: {
        type: 'object',
        properties: { present: countField, absent: countField, late: countField }
      }
    },
    GradeDistribution: {
      type: 'object',
      properties: { A: countField, B: countField, C: countField, D: countField, F: countField }
    },
    MonthlyTotals: {
      type: 'object',
      description: 'One entry per month (`YYYY-MM`).',
      additionalProperties: { type: 'number' }
    },
    AssignmentCompletion: {
      type: 'object',
      properties: { assigned: countField, submitted: countField, completion_rate: rateField }
    },
    QuizPerformance: {
      type: 'object',
      properties: { avg_score: rateField, attempts: countField, pass_rate: rateField }
    },
    TopStudent: {
      type: 'object',
      properties: {
        student_id: genericId,
        student_code: { type: 'string' },
        full_name: { type: 'string' },
        avg_score: { type: 'number', format: 'float' },
        graded_items: countField
      }
    },
    AttendanceSummary: {
      type: 'object',
      properties: {
        today_attendance_rate: rateField,
        weekly_attendance_rate: rateField,
        overall_attendance_rate: rateField,
        records_today: countField,
        records_week: countField
      }
    }
  }
};
