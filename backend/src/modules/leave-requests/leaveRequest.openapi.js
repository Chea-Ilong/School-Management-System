import { genericId, dateField, dateTimeField, ADMIN, EVERYONE } from '../../shared/docs/schemaFields.js';

const REQUESTER_SCOPE = 'Only the person who filed it, a parent of the named student, or an admin.';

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
  operations: {
    'GET /api/leave-requests': {
      summary: 'List leave requests',
      notes: "For a teacher, `status` is the only filter that also applies to their students' requests.",
      roles: EVERYONE,
      scope: 'Parents and students see requests they filed. Teachers see their own and those of students in their classes.',
      list: 'paged',
      filters: ['status', 'student_id', 'user_id'],
      returns: 'LeaveRequest'
    },
    'POST /api/leave-requests': {
      summary: 'File a leave request',
      notes: 'Notifies the admins. Without a `student_id` the leave is for the person filing it.',
      roles: EVERYONE,
      scope: 'A parent may name a linked child, and a student only themselves.',
      body: 'LeaveRequestCreateRequest',
      returns: 'LeaveRequest'
    },
    'GET /api/leave-requests/{id}': {
      summary: 'Get a leave request',
      roles: EVERYONE,
      scope: REQUESTER_SCOPE,
      returns: 'LeaveRequest'
    },
    'PUT /api/leave-requests/{id}': {
      summary: 'Approve or reject a leave request',
      notes:
        'Only the status and review comment can change. Approving a request that names a student marks each of its days as excused in the class they enrolled in last. Undoing the approval does not restore the attendance.',
      roles: ADMIN,
      body: 'LeaveRequestUpdateRequest',
      returns: 'LeaveRequest'
    },
    'DELETE /api/leave-requests/{id}': {
      summary: 'Delete a leave request',
      notes: 'Returns the deleted row.',
      roles: EVERYONE,
      scope: REQUESTER_SCOPE,
      returns: 'LeaveRequest'
    }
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
        user_id: { ...genericId, description: 'Ignored unless the caller is an admin.' },
        student_id: genericId,
        start_date: dateField,
        end_date: dateField,
        reason: { type: 'string', minLength: 5 },
        doctor_note_url: { type: 'string', format: 'uri' },
        status: {
          type: 'string',
          enum: ['pending', 'approved', 'rejected'],
          description: 'Ignored unless the caller is an admin.'
        }
      }
    },
    LeaveRequestUpdateRequest: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['pending', 'approved', 'rejected'] },
        review_comment: {
          type: 'string',
          nullable: true,
          description: "The reviewer's note. The requester's reason is kept separately."
        }
      },
      additionalProperties: false
    }
  },
  requestExamples: {
    LeaveRequestCreateRequest: { student_id: '22222222-2222-4222-8222-222222222222', start_date: '2026-04-03', end_date: '2026-04-05', reason: 'Medical leave' },
    LeaveRequestUpdateRequest: { status: 'rejected', review_comment: 'Insufficient documentation.' }
  }
};
