import { genericId, dateTimeField, STAFF, SCHOOL } from '../../shared/docs/schemaFields.js';

const CLASS_SCOPE = 'Teachers are limited to class subjects they teach; students to their enrolled classes.';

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
    locked: false
  }
};

export default {
  examples: {
    ...examples,
    DiscussionThreadWithMessages: { ...examples.DiscussionThread, messages: [examples.DiscussionMessage] }
  },
  tagDescriptions: {
    Discussions: 'Class discussion threads, replies, and lock controls.'
  },
  operations: {
    'GET /api/discussions': {
      summary: 'List discussion threads',
      notes: 'Without their messages.',
      roles: SCHOOL,
      scope: CLASS_SCOPE,
      list: 'adminPaged',
      filters: ['class_subject_id', 'locked'],
      returns: 'DiscussionThread'
    },
    'POST /api/discussions': {
      summary: 'Start a discussion thread',
      roles: SCHOOL,
      scope: CLASS_SCOPE,
      body: 'DiscussionThreadCreateRequest',
      returns: 'DiscussionThread'
    },
    'GET /api/discussions/{id}': {
      summary: 'Get a thread with its messages',
      roles: SCHOOL,
      scope: CLASS_SCOPE,
      returns: 'DiscussionThreadWithMessages'
    },
    'POST /api/discussions/{id}/messages': {
      summary: 'Reply to a thread',
      notes: 'Students cannot reply to a locked thread; admins and teachers still can.',
      roles: SCHOOL,
      scope: CLASS_SCOPE,
      body: 'DiscussionMessageCreateRequest',
      returns: 'DiscussionMessage'
    },
    'PUT /api/discussions/{id}/lock': {
      summary: 'Lock or unlock a thread',
      roles: STAFF,
      scope: 'Teachers are limited to class subjects they teach.',
      body: 'DiscussionLockRequest',
      returns: 'DiscussionThread'
    }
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
        created_at: dateTimeField
      }
    },
    DiscussionThreadWithMessages: {
      allOf: [
        { $ref: '#/components/schemas/DiscussionThread' },
        {
          type: 'object',
          properties: {
            messages: { type: 'array', items: { $ref: '#/components/schemas/DiscussionMessage' } }
          }
        }
      ]
    },
    DiscussionThreadCreateRequest: {
      type: 'object',
      required: ['class_subject_id', 'title'],
      properties: {
        class_subject_id: genericId,
        title: { type: 'string' },
        body: { type: 'string', maxLength: 5000 }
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
  }
};
