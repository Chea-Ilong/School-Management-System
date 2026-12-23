import { genericId, dateField, dateTimeField } from '../../shared/docs/schemaFields.js';

export const examples = {
  LeaveRequest: {
    id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    user_id: '99999999-9999-4999-8999-999999999999',
    start_date: '2026-04-03',
    end_date: '2026-04-05',
    reason: 'Medical leave',
    status: 'pending'
  }
};

export default {
  examples,
  tagDescriptions: {
    'Leave Requests': 'Student/parent/teacher leave request workflows.'
  },
  resourceSchemas: {
    'leave-requests': 'LeaveRequest'
  },
  requestSchemas: {
    'POST /api/leave-requests': 'LeaveRequestCreateRequest',
    'PUT /api/leave-requests/{id}': 'LeaveRequestUpdateRequest'
  },
  roleNotesByOperation: {
    'GET /api/leave-requests': 'Admin sees all; parent and student see their own; a teacher sees their own plus those of students in their assigned classes.',
    'POST /api/leave-requests': 'Admin, parent, student and teacher roles. A parent may file for a linked child and a student for themselves; user_id and status are ignored for non-admins.',
    'GET /api/leave-requests/{id}': 'The requester, a parent of the named student, or an admin.',
    'DELETE /api/leave-requests/{id}': 'The requester, a parent of the named student, or an admin.'
  },
  roleNotesByPrefix: {
    '/api/leave-requests': 'Admin, parent, student, and teacher roles; updates are admin-controlled.'
  },
  schemas: {
    LeaveRequest: {
      type: 'object',
      properties: {
        id: genericId,
        user_id: genericId,
        student_id: { ...genericId, nullable: true },
        start_date: dateField,
        end_date: dateField,
        reason: { type: 'string' },
        doctor_note_url: { type: 'string', nullable: true },
        status: { type: 'string', enum: ['pending', 'approved', 'rejected'] },
        review_comment: { type: 'string', nullable: true },
        reviewed_by: { ...genericId, nullable: true },
        reviewed_at: { ...dateTimeField, nullable: true },
        created_at: dateTimeField
      }
    },
    LeaveRequestCreateRequest: {
      type: 'object',
      required: ['start_date', 'end_date', 'reason'],
      properties: {
        user_id: genericId,
        student_id: genericId,
        start_date: dateField,
        end_date: dateField,
        reason: { type: 'string', minLength: 5 },
        doctor_note_url: { type: 'string', format: 'uri' },
        status: {
          type: 'string',
          enum: ['pending', 'approved', 'rejected'],
          description: 'Admin only. Any other role always creates a pending request.'
        }
      }
    },
    LeaveRequestUpdateRequest: {
      type: 'object',
      description:
        'Review-only. The request body, dates and the requester\'s reason are immutable after creation; reviewed_by and reviewed_at are stamped server-side from the authenticated reviewer.',
      properties: {
        status: { type: 'string', enum: ['pending', 'approved', 'rejected'] },
        review_comment: {
          type: 'string',
          nullable: true,
          description: "The reviewer's note. Stored separately so it never overwrites the requester's reason."
        }
      },
      additionalProperties: false
    }
  },
  requestExamples: {
    LeaveRequestCreateRequest: { student_id: '22222222-2222-4222-8222-222222222222', start_date: '2026-04-03', end_date: '2026-04-05', reason: 'Medical leave' },
    LeaveRequestUpdateRequest: { status: 'rejected', review_comment: 'Insufficient documentation.' }
  },
  responseExamples: {
    'POST /api/leave-requests': examples.LeaveRequest
  }
};
