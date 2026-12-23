import { genericId, dateTimeField } from '../../shared/docs/schemaFields.js';

export const examples = {
  DiscussionMessage: {
    id: '83838383-8383-4383-8383-838383838383',
    thread_id: '84848484-8484-4484-8484-848484848484',
    message: 'Please read chapter 1 before class.',
    created_by_user_id: '11111111-1111-4111-8111-111111111111',
    created_by_role: 'teacher'
  },
  DiscussionThread: {
    id: '84848484-8484-4484-8484-848484848484',
    class_subject_id: '66666666-6666-4666-8666-666666666666',
    title: 'Chapter 1 Questions',
    body: 'Post your questions before Friday.',
    created_by_user_id: '11111111-1111-4111-8111-111111111111',
    created_by_role: 'teacher',
    locked: false,
    messages: [
      {
        id: '83838383-8383-4383-8383-838383838383',
        message: 'Please read chapter 1 before class.'
      }
    ]
  }
};

export default {
  examples,
  tagDescriptions: {
    Discussions: 'Class discussion threads, replies, and lock controls.'
  },
  resourceSchemas: {
    discussions: 'DiscussionThread'
  },
  requestSchemas: {
    'POST /api/discussions': 'DiscussionThreadCreateRequest',
    'POST /api/discussions/{id}/messages': 'DiscussionMessageCreateRequest',
    'PUT /api/discussions/{id}/lock': 'DiscussionLockRequest'
  },
  roleNotesByPrefix: {
    '/api/discussions': 'Admin, teacher, and student roles; lock control is admin/teacher only.'
  },
  schemas: {
    DiscussionMessage: {
      type: 'object',
      properties: {
        id: genericId,
        thread_id: genericId,
        message: { type: 'string' },
        created_by_user_id: genericId,
        created_by_role: { type: 'string', enum: ['admin', 'teacher', 'student'] },
        created_at: dateTimeField
      }
    },
    DiscussionThread: {
      type: 'object',
      properties: {
        id: genericId,
        class_subject_id: genericId,
        title: { type: 'string' },
        body: { type: 'string', nullable: true },
        created_by_user_id: genericId,
        created_by_role: { type: 'string', enum: ['admin', 'teacher', 'student'] },
        locked: { type: 'boolean' },
        created_at: dateTimeField,
        messages: {
          type: 'array',
          items: { $ref: '#/components/schemas/DiscussionMessage' }
        }
      }
    },
    DiscussionThreadCreateRequest: {
      type: 'object',
      required: ['class_subject_id', 'title'],
      properties: {
        class_subject_id: genericId,
        title: { type: 'string' },
        body: { type: 'string' }
      }
    },
    DiscussionMessageCreateRequest: {
      type: 'object',
      required: ['message'],
      properties: {
        message: { type: 'string' }
      }
    },
    DiscussionLockRequest: {
      type: 'object',
      required: ['locked'],
      properties: {
        locked: { type: 'boolean' }
      }
    }
  },
  requestExamples: {
    DiscussionThreadCreateRequest: {
      class_subject_id: '66666666-6666-4666-8666-666666666666',
      title: 'Chapter 1 Questions',
      body: 'Post your questions before Friday.'
    },
    DiscussionMessageCreateRequest: { message: 'Can you explain question 3 again?' },
    DiscussionLockRequest: { locked: true }
  },
  responseExamples: {
    'POST /api/discussions': examples.DiscussionThread,
    'POST /api/discussions/{id}/messages': examples.DiscussionMessage,
    'PUT /api/discussions/{id}/lock': { ...examples.DiscussionThread, locked: true }
  }
};
