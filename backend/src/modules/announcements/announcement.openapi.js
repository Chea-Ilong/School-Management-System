import { genericId, dateTimeField, roleEnum, ADMIN, SCHOOL } from '../../shared/docs/schemaFields.js';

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
  operations: {
    'GET /api/announcements': {
      summary: 'List announcements',
      notes: 'Filters apply to admins only; other roles always get everything they can see.',
      roles: SCHOOL,
      scope: 'Teachers and students only see announcements aimed at everyone or their role, and at no class or one of theirs.',
      list: 'adminPaged',
      filters: ['target_role', 'class_id'],
      returns: 'Announcement'
    },
    'POST /api/announcements': {
      summary: 'Create an announcement',
      notes: 'Also notifies the people it is for: everyone, one role, or the students, parents and teachers of the class. Parents read it through the parent portal.',
      roles: ADMIN,
      body: 'AnnouncementCreateRequest',
      returns: 'Announcement'
    },
    'GET /api/announcements/{id}': {
      summary: 'Get an announcement',
      roles: SCHOOL,
      scope: 'Teachers and students only see announcements aimed at everyone or their role, and at no class or one of theirs.',
      returns: 'Announcement'
    },
    'PUT /api/announcements/{id}': {
      summary: 'Update an announcement',
      notes: 'Send only the fields to change.',
      roles: ADMIN,
      body: 'AnnouncementUpdateRequest',
      returns: 'Announcement'
    },
    'DELETE /api/announcements/{id}': {
      summary: 'Delete an announcement',
      notes: 'Returns the deleted row.',
      roles: ADMIN,
      returns: 'Announcement'
    }
  },
  schemas: {
    Announcement: {
      type: 'object',
      properties: {
        id: genericId,
        title: { type: 'string' },
        content: { type: 'string' },
        target_role: { type: 'string', enum: roleEnum, nullable: true },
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
        target_role: { type: 'string', enum: roleEnum, nullable: true },
        class_id: { ...genericId, nullable: true }
      }
    },
    AnnouncementUpdateRequest: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        content: { type: 'string' },
        target_role: { type: 'string', enum: roleEnum, nullable: true },
        class_id: { ...genericId, nullable: true }
      }
    }
  },
  requestExamples: {
    AnnouncementCreateRequest: { title: 'Parent Meeting', content: 'Parent meeting starts at 4 PM in room 201.', target_role: 'student' },
    AnnouncementUpdateRequest: { title: 'Parent Meeting Updated', content: 'Meeting moved to room 203.' }
  }
};
