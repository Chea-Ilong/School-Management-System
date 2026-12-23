export const examples = {
  AnalyticsPoint: {
    label: '2026-03',
    value: 87.5,
    group: 'attendance'
  }
};

export default {
  examples,
  tagDescriptions: {
    Analytics: 'Aggregated dashboard metrics for attendance, grades, revenue, enrollments, assignments, quizzes, and student performance.'
  },
  resourceSchemas: {
    analytics: 'AnalyticsPoint'
  },
  responseSchemas: {
    'GET /api/analytics/attendance-trends': 'AnalyticsPoint',
    'GET /api/analytics/grade-distributions': 'AnalyticsPoint',
    'GET /api/analytics/monthly-revenue': 'AnalyticsPoint'
  },
  roleNotesByOperation: {
    'GET /api/analytics/monthly-revenue': 'Admin only: school-wide revenue has no class dimension to scope by.'
  },
  roleNotesByPrefix: {
    '/api/analytics': 'Admin and teacher roles.'
  },
  schemas: {
    AnalyticsPoint: {
      type: 'object',
      properties: {
        label: { type: 'string' },
        value: { type: 'number', format: 'float' },
        group: { type: 'string', nullable: true },
        period: { type: 'string', nullable: true }
      },
      additionalProperties: true
    }
  },
  responseExamples: {
    'GET /api/analytics/attendance-trends': [examples.AnalyticsPoint],
    'GET /api/analytics/grade-distributions': [{ label: 'A', value: 12 }, { label: 'B', value: 18 }],
    'GET /api/analytics/monthly-revenue': [{ label: '2026-01', value: 4500 }, { label: '2026-02', value: 5100 }]
  }
};
