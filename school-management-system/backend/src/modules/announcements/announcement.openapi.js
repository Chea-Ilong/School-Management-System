import { genericId, dateTimeField, targetRoleEnum } from '../../shared/docs/schemaFields.js';

export const examples = {
  Announcement: {
    id: '60606060-6060-4060-8060-606060606060',
    title: 'Parent Meeting',
    content: 'Parent meeting starts at 4 PM in room 201.',
    target_role: 'student'
  }
};

export default {
  examples,
  tagDescriptions: {
    Announcements: 'School-wide, role-targeted, and class-targeted announcements.'
  },
  resourceSchemas: {
    announcements: 'Announcement'
  },
  requestSchemas: {
    'POST /api/announcements': 'AnnouncementCreateRequest',
    'PUT /api/announcements/{id}': 'AnnouncementUpdateRequest'
  },
  roleNotesByPrefix: {
    '/api/announcements': 'Admin, teacher, and student roles; writes are admin-only.'
  },
  schemas: {
    Announcement: {
      type: 'object',
      properties: {
        id: genericId,
        title: { type: 'string' },
        content: { type: 'string' },
        target_role: { type: 'string', enum: targetRoleEnum, nullable: true },
        class_id: { ...genericId, nullable: true },
        posted_by: { ...genericId, nullable: true },
        created_at: dateTimeField
      }
    },
    AnnouncementCreateRequest: {
      type: 'object',
      required: ['title', 'content'],
      properties: {
        title: { type: 'string' },
        content: { type: 'string' },
        target_role: { type: 'string', enum: targetRoleEnum },
        class_id: genericId,
        posted_by: genericId
      }
    },
    AnnouncementUpdateRequest: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        content: { type: 'string' },
        target_role: { type: 'string', enum: targetRoleEnum },
        class_id: genericId,
        posted_by: genericId
      }
    }
  },
  requestExamples: {
    AnnouncementCreateRequest: { title: 'Parent Meeting', content: 'Parent meeting starts at 4 PM in room 201.', target_role: 'student' },
    AnnouncementUpdateRequest: { title: 'Parent Meeting Updated', content: 'Meeting moved to room 203.' }
  },
  responseExamples: {
    'POST /api/announcements': examples.Announcement
  }
};
