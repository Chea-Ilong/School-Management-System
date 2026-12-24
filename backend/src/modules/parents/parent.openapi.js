import { genericId, dateTimeField, ADMIN, PORTAL } from '../../shared/docs/schemaFields.js';
import { examples as studentExamples } from '../students/student.openapi.js';

const LINKED_CHILD = 'Only for a linked child. An admin also needs a parent profile, or gets a 404.';

export default {
  examples: {
    Parent: {
      id: '86868686-8686-4686-8686-868686868686',
      user_id: '99999999-9999-4999-8999-999999999999',
      phone: '+1-555-4040',
      address: '14 Elm Street',
      created_at: '2026-03-31T10:00:00.000Z'
    },
    LinkedStudent: { ...studentExamples.Student, relationship_type: 'guardian' },
    StudentParentLink: {
      student_id: studentExamples.Student.id,
      parent_id: '86868686-8686-4686-8686-868686868686',
      relationship_type: 'guardian',
      created_at: '2026-03-31T10:00:00.000Z'
    }
  },
  tagDescriptions: {
    Parents: 'Parent profiles, links to students, and the read-only view of a linked child.'
  },
  operations: {
    'GET /api/parents': {
      summary: 'List parent profiles',
      roles: ADMIN,
      list: 'array',
      filters: ['user_id', 'phone'],
      returns: 'Parent'
    },
    'POST /api/parents': {
      summary: 'Create a parent profile',
      notes: 'Create the login first with `POST /api/users`, using the role `parent`. The parent sees nothing until a student is linked.',
      roles: ADMIN,
      body: 'ParentCreateRequest',
      returns: 'Parent',
      conflict: 'The user already has a parent profile'
    },
    'GET /api/parents/{parentId}/students': {
      summary: 'List the students linked to a parent',
      roles: ADMIN,
      list: 'array',
      returns: 'LinkedStudent'
    },
    'POST /api/parents/{parentId}/students/{studentId}': {
      summary: 'Link a student to a parent',
      notes: 'Both ids go in the path; the body is optional.',
      roles: ADMIN,
      body: 'ParentLinkRequest',
      bodyOptional: true,
      returns: 'StudentParentLink',
      conflict: 'The student is already linked to this parent'
    },
    'DELETE /api/parents/{parentId}/students/{studentId}': {
      summary: 'Unlink a student from a parent',
      notes: 'Also succeeds when they were not linked.',
      roles: ADMIN,
      returns: null
    },
    'GET /api/parents/students': {
      summary: 'List your linked children',
      roles: PORTAL,
      scope: 'An admin also needs a parent profile, or gets a 404.',
      list: 'array',
      returns: 'LinkedStudent'
    },
    'GET /api/parents/students/{studentId}/attendance': {
      summary: "List a child's attendance",
      roles: PORTAL,
      scope: LINKED_CHILD,
      list: 'array',
      filters: ['class_id', 'date', 'status'],
      returns: 'Attendance'
    },
    'GET /api/parents/students/{studentId}/grades': {
      summary: "List a child's grades",
      roles: PORTAL,
      scope: LINKED_CHILD,
      list: 'array',
      filters: ['assignment_id'],
      returns: 'Grade'
    },
    'GET /api/parents/students/{studentId}/report-cards': {
      summary: "List a child's report cards",
      notes: 'Published cards only, without their `entries`.',
      roles: PORTAL,
      scope: LINKED_CHILD,
      list: 'array',
      filters: ['class_id', 'term_label', 'academic_year'],
      returns: 'ReportCard'
    },
    'GET /api/parents/students/{studentId}/assignments': {
      summary: "List a child's assignments",
      roles: PORTAL,
      scope: LINKED_CHILD,
      list: 'array',
      filters: ['class_subject_id'],
      returns: 'Assignment'
    },
    'GET /api/parents/students/{studentId}/materials': {
      summary: "List a child's learning materials",
      roles: PORTAL,
      scope: LINKED_CHILD,
      list: 'array',
      filters: ['class_subject_id'],
      returns: 'Material'
    },
    'GET /api/parents/students/{studentId}/timetable': {
      summary: "List a child's timetable",
      roles: PORTAL,
      scope: LINKED_CHILD,
      list: 'array',
      filters: ['class_subject_id', 'day_of_week'],
      returns: 'TimetableEntry'
    },
    'GET /api/parents/students/{studentId}/quizzes': {
      summary: "List a child's quizzes",
      notes: 'Questions come without `correct_option` and `expected_answer`.',
      roles: PORTAL,
      scope: LINKED_CHILD,
      list: 'array',
      filters: ['class_subject_id'],
      returns: 'Quiz'
    },
    'GET /api/parents/students/{studentId}/announcements': {
      summary: "List a child's announcements",
      notes: 'The announcements the child can see.',
      roles: PORTAL,
      scope: LINKED_CHILD,
      list: 'array',
      filters: ['class_id'],
      returns: 'Announcement'
    },
    'GET /api/parents/students/{studentId}/calendar-events': {
      summary: "List a child's calendar events",
      notes: 'The events the child can see.',
      roles: PORTAL,
      scope: LINKED_CHILD,
      list: 'array',
      filters: ['event_type', 'class_id'],
      returns: 'CalendarEvent'
    }
  },
  schemas: {
    LinkedStudent: {
      allOf: [
        { $ref: '#/components/schemas/Student' },
        {
          type: 'object',
          properties: {
            relationship_type: { type: 'string', nullable: true },
            users: { type: 'object', nullable: true, properties: { full_name: { type: 'string' } } }
          }
        }
      ]
    },
    StudentParentLink: {
      type: 'object',
      properties: {
        student_id: genericId,
        parent_id: genericId,
        relationship_type: { type: 'string', nullable: true },
        created_at: dateTimeField
      }
    },
    ParentLinkRequest: {
      type: 'object',
      properties: {
        relationship_type: { type: 'string', maxLength: 50, default: 'parent' }
      }
    },
    Parent: {
      type: 'object',
      properties: {
        id: genericId,
        user_id: genericId,
        phone: { type: 'string', nullable: true },
        address: { type: 'string', nullable: true },
        created_at: dateTimeField
      }
    },
    ParentCreateRequest: {
      type: 'object',
      required: ['user_id'],
      properties: {
        user_id: genericId,
        phone: { type: 'string', maxLength: 50 },
        address: { type: 'string', maxLength: 300 }
      }
    }
  },
  requestExamples: {
    ParentCreateRequest: { user_id: '99999999-9999-4999-8999-999999999999', phone: '+1-555-4040' },
    ParentLinkRequest: { relationship_type: 'guardian' }
  }
};
