import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://example.supabase.co';
process.env.SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'anon-key';
process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'service-role-key';
process.env.CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:4200';

const [
  { default: app },
  { supabaseAdmin },
  { userModel },
  { attendanceModel },
  { announcementModel },
  { gradeModel },
  { materialModel },
  { submissionModel },
  { quizModel },
  { quizBankQuestionModel },
  { quizAttemptModel },
  { timetableEntryModel },
  { calendarEventModel },
  { classModel },
  { classSubjectModel },
  { assignmentModel },
  { enrollmentModel },
  { reportCardModel },
  { reportCardEntryModel },
  { discussionThreadModel },
  { discussionMessageModel },
  { studentModel },
  { accessService },
  { storageService },
  { HttpError }
] =
  await Promise.all([
    import('../src/app.js'),
    import('../src/shared/config/supabaseClient.js'),
    import('../src/modules/users/user.model.js'),
    import('../src/modules/attendance/attendance.model.js'),
    import('../src/modules/announcements/announcement.model.js'),
    import('../src/modules/grades/grade.model.js'),
    import('../src/modules/materials/material.model.js'),
    import('../src/modules/submissions/submission.model.js'),
    import('../src/modules/quizzes/quiz.model.js'),
    import('../src/modules/quizzes/quizBankQuestion.model.js'),
    import('../src/modules/quizzes/quizAttempt.model.js'),
    import('../src/modules/timetable/timetableEntry.model.js'),
    import('../src/modules/calendar-events/calendarEvent.model.js'),
    import('../src/modules/classes/class.model.js'),
    import('../src/modules/class-subjects/classSubject.model.js'),
    import('../src/modules/assignments/assignment.model.js'),
    import('../src/modules/enrollments/enrollment.model.js'),
    import('../src/modules/report-cards/reportCard.model.js'),
    import('../src/modules/report-cards/reportCardEntry.model.js'),
    import('../src/modules/discussions/discussionThread.model.js'),
    import('../src/modules/discussions/discussionMessage.model.js'),
    import('../src/modules/students/student.model.js'),
    import('../src/shared/access/access.service.js'),
    import('../src/shared/storage/storage.service.js'),
    import('../src/shared/utils/httpError.js')
  ]);

const authUser = { id: '11111111-1111-4111-8111-111111111111', email: 'admin@example.com' };
const adminAppUser = {
  id: '22222222-2222-4222-8222-222222222222',
  auth_user_id: authUser.id,
  full_name: 'Admin User',
  email: 'admin@example.com',
  role: 'admin'
};

let currentAppUser = adminAppUser;

const originalGetUser = supabaseAdmin.auth.getUser;
const originalCreateAuthUser = supabaseAdmin.auth.admin.createUser;
const originalDeleteAuthUser = supabaseAdmin.auth.admin.deleteUser;
const originalUpdateAuthUser = supabaseAdmin.auth.admin.updateUserById;
const originalFrom = supabaseAdmin.from;
const originals = {
  userList: userModel.getAll,
  userCreate: userModel.create,
  userGetById: userModel.getById,
  userUpdate: userModel.update,
  userRemove: userModel.remove,
  attendanceCreate: attendanceModel.create,
  announcementCreate: announcementModel.create,
  announcementGetVisible: announcementModel.getVisible,
  gradeGetByStudentId: gradeModel.getByStudentId,
  gradeCreate: gradeModel.create,
  materialGetByClassSubjectIds: materialModel.getByClassSubjectIds,
  materialCreate: materialModel.create,
  submissionGetByAssignmentIds: submissionModel.getByAssignmentIds,
  submissionGetByStudentId: submissionModel.getByStudentId,
  submissionGetByAssignmentAndStudent: submissionModel.getByAssignmentAndStudent,
  submissionCreate: submissionModel.create,
  submissionUpdate: submissionModel.update,
  quizGetAll: quizModel.getAll,
  quizGetByClassSubjectIds: quizModel.getByClassSubjectIds,
  quizGetById: quizModel.getById,
  quizCreate: quizModel.create,
  quizBankQuestionGetByTeacherId: quizBankQuestionModel.getByTeacherId,
  quizBankQuestionGetByIds: quizBankQuestionModel.getByIds,
  quizBankQuestionCreate: quizBankQuestionModel.create,
  quizAttemptGetAll: quizAttemptModel.getAll,
  quizAttemptGetByQuizIds: quizAttemptModel.getByQuizIds,
  quizAttemptGetByStudentId: quizAttemptModel.getByStudentId,
  quizAttemptGetAllByQuizAndStudent: quizAttemptModel.getAllByQuizAndStudent,
  quizAttemptGetByQuizAndStudent: quizAttemptModel.getByQuizAndStudent,
  quizAttemptGetById: quizAttemptModel.getById,
  quizAttemptCreate: quizAttemptModel.create,
  quizAttemptUpdate: quizAttemptModel.update,
  timetableEntryGetAll: timetableEntryModel.getAll,
  timetableEntryGetById: timetableEntryModel.getById,
  timetableEntryGetByClassSubjectIds: timetableEntryModel.getByClassSubjectIds,
  timetableEntryCreate: timetableEntryModel.create,
  calendarEventGetAll: calendarEventModel.getAll,
  calendarEventGetById: calendarEventModel.getById,
  calendarEventGetVisible: calendarEventModel.getVisible,
  calendarEventCreate: calendarEventModel.create,
  classGetByIds: classModel.getByIds,
  classSubjectGetByClassIds: classSubjectModel.getByClassIds,
  classSubjectGetById: classSubjectModel.getById,
  assignmentGetByClassSubjectIds: assignmentModel.getByClassSubjectIds,
  assignmentCreate: assignmentModel.create,
  assignmentGetById: assignmentModel.getById,
  enrollmentGetByStudentId: enrollmentModel.getByStudentId,
  reportCardGetAll: reportCardModel.getAll,
  reportCardGetByStudentId: reportCardModel.getByStudentId,
  reportCardGetByClassIds: reportCardModel.getByClassIds,
  reportCardGetByNaturalKey: reportCardModel.getByNaturalKey,
  reportCardGetById: reportCardModel.getById,
  reportCardCreate: reportCardModel.create,
  reportCardUpdate: reportCardModel.update,
  reportCardEntryGetByReportCardIds: reportCardEntryModel.getByReportCardIds,
  reportCardEntryReplaceForReportCard: reportCardEntryModel.replaceForReportCard,
  discussionThreadGetAll: discussionThreadModel.getAll,
  discussionThreadGetByClassSubjectIds: discussionThreadModel.getByClassSubjectIds,
  discussionThreadGetById: discussionThreadModel.getById,
  discussionThreadCreate: discussionThreadModel.create,
  discussionThreadUpdate: discussionThreadModel.update,
  discussionMessageGetByThreadId: discussionMessageModel.getByThreadId,
  discussionMessageCreate: discussionMessageModel.create,
  studentGetByClassIds: studentModel.getByClassIds,
  getTeacherProfile: accessService.getTeacherProfile,
  getTeacherClassSubjects: accessService.getTeacherClassSubjects,
  getTeacherClassIds: accessService.getTeacherClassIds,
  getStudentProfile: accessService.getStudentProfile,
  getStudentClassIds: accessService.getStudentClassIds,
  ensureTeacherHasClassAccess: accessService.ensureTeacherHasClassAccess,
  ensureTeacherHasClassSubjectAccess: accessService.ensureTeacherHasClassSubjectAccess,
  ensureTeacherHasAssignmentAccess: accessService.ensureTeacherHasAssignmentAccess,
  ensureTeacherHasStudentAccess: accessService.ensureTeacherHasStudentAccess,
  ensureStudentHasClassSubjectAccess: accessService.ensureStudentHasClassSubjectAccess,
  ensureAppUserCanAccessClassSubject: accessService.ensureAppUserCanAccessClassSubject,
  ensureAppUserCanAccessStudent: accessService.ensureAppUserCanAccessStudent,
  ensureStudentBelongsToClass: accessService.ensureStudentBelongsToClass,
  ensureStudentOwnsRecord: accessService.ensureStudentOwnsRecord,
  listFilesByEntity: storageService.listFilesByEntity,
  uploadFiles: storageService.uploadFiles,
  deleteFilesByEntity: storageService.deleteFilesByEntity
};

const stubAuth = () => {
  supabaseAdmin.auth.getUser = async () => ({
    data: { user: authUser },
    error: null
  });

  supabaseAdmin.from = (table) => {
    assert.equal(table, 'users');

    return {
      select() {
        return this;
      },
      eq() {
        return this;
      },
      async single() {
        return { data: currentAppUser, error: null };
      }
    };
  };
};

const restoreAll = () => {
  currentAppUser = adminAppUser;
  supabaseAdmin.auth.getUser = originalGetUser;
  supabaseAdmin.auth.admin.createUser = originalCreateAuthUser;
  supabaseAdmin.auth.admin.deleteUser = originalDeleteAuthUser;
  supabaseAdmin.auth.admin.updateUserById = originalUpdateAuthUser;
  supabaseAdmin.from = originalFrom;

  userModel.getAll = originals.userList;
  userModel.create = originals.userCreate;
  userModel.getById = originals.userGetById;
  userModel.update = originals.userUpdate;
  userModel.remove = originals.userRemove;
  attendanceModel.create = originals.attendanceCreate;
  announcementModel.create = originals.announcementCreate;
  announcementModel.getVisible = originals.announcementGetVisible;
  gradeModel.getByStudentId = originals.gradeGetByStudentId;
  gradeModel.create = originals.gradeCreate;
  materialModel.getByClassSubjectIds = originals.materialGetByClassSubjectIds;
  materialModel.create = originals.materialCreate;
  submissionModel.getByAssignmentIds = originals.submissionGetByAssignmentIds;
  submissionModel.getByStudentId = originals.submissionGetByStudentId;
  submissionModel.getByAssignmentAndStudent = originals.submissionGetByAssignmentAndStudent;
  submissionModel.create = originals.submissionCreate;
  submissionModel.update = originals.submissionUpdate;
  quizModel.getAll = originals.quizGetAll;
  quizModel.getByClassSubjectIds = originals.quizGetByClassSubjectIds;
  quizModel.getById = originals.quizGetById;
  quizModel.create = originals.quizCreate;
  quizBankQuestionModel.getByTeacherId = originals.quizBankQuestionGetByTeacherId;
  quizBankQuestionModel.getByIds = originals.quizBankQuestionGetByIds;
  quizBankQuestionModel.create = originals.quizBankQuestionCreate;
  quizAttemptModel.getAll = originals.quizAttemptGetAll;
  quizAttemptModel.getByQuizIds = originals.quizAttemptGetByQuizIds;
  quizAttemptModel.getByStudentId = originals.quizAttemptGetByStudentId;
  quizAttemptModel.getAllByQuizAndStudent = originals.quizAttemptGetAllByQuizAndStudent;
  quizAttemptModel.getByQuizAndStudent = originals.quizAttemptGetByQuizAndStudent;
  quizAttemptModel.getById = originals.quizAttemptGetById;
  quizAttemptModel.create = originals.quizAttemptCreate;
  quizAttemptModel.update = originals.quizAttemptUpdate;
  timetableEntryModel.getAll = originals.timetableEntryGetAll;
  timetableEntryModel.getById = originals.timetableEntryGetById;
  timetableEntryModel.getByClassSubjectIds = originals.timetableEntryGetByClassSubjectIds;
  timetableEntryModel.create = originals.timetableEntryCreate;
  calendarEventModel.getAll = originals.calendarEventGetAll;
  calendarEventModel.getById = originals.calendarEventGetById;
  calendarEventModel.getVisible = originals.calendarEventGetVisible;
  calendarEventModel.create = originals.calendarEventCreate;
  classModel.getByIds = originals.classGetByIds;
  classSubjectModel.getByClassIds = originals.classSubjectGetByClassIds;
  classSubjectModel.getById = originals.classSubjectGetById;
  assignmentModel.getByClassSubjectIds = originals.assignmentGetByClassSubjectIds;
  assignmentModel.create = originals.assignmentCreate;
  assignmentModel.getById = originals.assignmentGetById;
  enrollmentModel.getByStudentId = originals.enrollmentGetByStudentId;
  reportCardModel.getAll = originals.reportCardGetAll;
  reportCardModel.getByStudentId = originals.reportCardGetByStudentId;
  reportCardModel.getByClassIds = originals.reportCardGetByClassIds;
  reportCardModel.getByNaturalKey = originals.reportCardGetByNaturalKey;
  reportCardModel.getById = originals.reportCardGetById;
  reportCardModel.create = originals.reportCardCreate;
  reportCardModel.update = originals.reportCardUpdate;
  reportCardEntryModel.getByReportCardIds = originals.reportCardEntryGetByReportCardIds;
  reportCardEntryModel.replaceForReportCard = originals.reportCardEntryReplaceForReportCard;
  discussionThreadModel.getAll = originals.discussionThreadGetAll;
  discussionThreadModel.getByClassSubjectIds = originals.discussionThreadGetByClassSubjectIds;
  discussionThreadModel.getById = originals.discussionThreadGetById;
  discussionThreadModel.create = originals.discussionThreadCreate;
  discussionThreadModel.update = originals.discussionThreadUpdate;
  discussionMessageModel.getByThreadId = originals.discussionMessageGetByThreadId;
  discussionMessageModel.create = originals.discussionMessageCreate;
  studentModel.getByClassIds = originals.studentGetByClassIds;
  accessService.getTeacherProfile = originals.getTeacherProfile;
  accessService.getTeacherClassSubjects = originals.getTeacherClassSubjects;
  accessService.getTeacherClassIds = originals.getTeacherClassIds;
  accessService.getStudentProfile = originals.getStudentProfile;
  accessService.getStudentClassIds = originals.getStudentClassIds;
  accessService.ensureTeacherHasClassAccess = originals.ensureTeacherHasClassAccess;
  accessService.ensureTeacherHasClassSubjectAccess = originals.ensureTeacherHasClassSubjectAccess;
  accessService.ensureTeacherHasAssignmentAccess = originals.ensureTeacherHasAssignmentAccess;
  accessService.ensureTeacherHasStudentAccess = originals.ensureTeacherHasStudentAccess;
  accessService.ensureStudentHasClassSubjectAccess = originals.ensureStudentHasClassSubjectAccess;
  accessService.ensureAppUserCanAccessClassSubject = originals.ensureAppUserCanAccessClassSubject;
  accessService.ensureAppUserCanAccessStudent = originals.ensureAppUserCanAccessStudent;
  accessService.ensureStudentBelongsToClass = originals.ensureStudentBelongsToClass;
  accessService.ensureStudentOwnsRecord = originals.ensureStudentOwnsRecord;
  storageService.listFilesByEntity = originals.listFilesByEntity;
  storageService.uploadFiles = originals.uploadFiles;
  storageService.deleteFilesByEntity = originals.deleteFilesByEntity;
};

test.beforeEach(() => {
  stubAuth();
  storageService.listFilesByEntity = async () => new Map();
  storageService.uploadFiles = async () => [];
  storageService.deleteFilesByEntity = async () => {};
});

test.afterEach(() => {
  restoreAll();
});

test('POST /api/auth/login rejects invalid payloads before controller logic', async () => {
  const response = await request(app).post('/api/auth/login').send({ email: 'not-an-email', password: '' });

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.match(response.body.message, /validation failed/i);
});

test('GET /api/users requires authentication', async () => {
  const response = await request(app).get('/api/users');

  assert.equal(response.status, 401);
  assert.match(response.body.message, /bearer token/i);
});

test('GET /api/openapi.json returns generated OpenAPI spec with core metadata', async () => {
  const response = await request(app).get('/api/openapi.json');

  assert.equal(response.status, 200);
  assert.equal(response.body.openapi, '3.0.3');
  assert.equal(response.body.info?.title, 'School Management System API');
  assert.ok(response.body.paths);
  assert.ok(response.body.paths['/api/auth/login']);
  assert.ok(response.body.paths['/api/parents/students']);
  assert.ok(response.body.paths['/api/invoices/admin']);
  assert.ok(response.body.components?.schemas);
  assert.ok(response.body.components.schemas.User);
  assert.ok(response.body.components.schemas.Parent);
  assert.ok(response.body.components.schemas.Invoice);
});

test('GET /api/direct-messages/contacts includes admin users for non-admin requester', async () => {
  currentAppUser = {
    id: '33333333-3333-4333-8333-333333333333',
    auth_user_id: authUser.id,
    full_name: 'Teacher User',
    email: 'teacher@example.com',
    role: 'teacher'
  };

  let usersSelectCall = 0;
  supabaseAdmin.from = (table) => {
    assert.equal(table, 'users');

    usersSelectCall += 1;

    if (usersSelectCall === 1) {
      return {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        async single() {
          return { data: currentAppUser, error: null };
        }
      };
    }

    if (usersSelectCall === 2) {
      return {
        select() {
          return this;
        },
        neq() {
          return this;
        },
        order() {
          return this;
        },
        async then(resolve) {
          resolve({
            data: [
              { id: '44444444-4444-4444-8444-444444444444', first_name: 'Tina', last_name: 'Teacher', role: 'teacher', email: 'tina@example.com' },
              { id: '55555555-5555-4555-8555-555555555555', first_name: 'Sam', last_name: 'Student', role: 'student', email: 'sam@example.com' }
            ],
            error: null
          });
        }
      };
    }

    return {
      select() {
        return this;
      },
      eq() {
        return this;
      },
      neq() {
        return this;
      },
      async then(resolve) {
        resolve({
          data: [
            { id: '66666666-6666-4666-8666-666666666666', first_name: 'Ada', last_name: 'Admin', role: 'admin', email: 'admin@example.com' }
          ],
          error: null
        });
      }
    };
  };

  const response = await request(app)
    .get('/api/direct-messages/contacts')
    .set('Authorization', 'Bearer test-token');

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.ok(Array.isArray(response.body.data));
  assert.ok(response.body.data.some((user) => user.role === 'admin'));
});

test('GET /api/docs is exposed for Swagger UI', async () => {
  const response = await request(app).get('/api/docs');

  assert.ok([200, 301, 302].includes(response.status));
});

test('GET /api/users rejects non-admin users', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '33333333-3333-4333-8333-333333333333',
    role: 'teacher'
  };

  const response = await request(app).get('/api/users').set('Authorization', 'Bearer token');

  assert.equal(response.status, 403);
  assert.match(response.body.message, /insufficient role permissions/i);
});

test('POST /api/attendance uses the authenticated teacher as marked_by', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '44444444-4444-4444-8444-444444444444',
    role: 'teacher'
  };

  accessService.getTeacherProfile = async () => ({ id: '55555555-5555-4555-8555-555555555555' });
  accessService.ensureTeacherHasClassAccess = async () => {};
  accessService.ensureStudentBelongsToClass = async () => {};
  attendanceModel.create = async (payload) => ({ id: '66666666-6666-4666-8666-666666666666', ...payload });

  const response = await request(app)
    .post('/api/attendance')
    .set('Authorization', 'Bearer token')
    .send({
      student_id: '77777777-7777-4777-8777-777777777777',
      class_id: '88888888-8888-4888-8888-888888888888',
      date: '2026-03-25',
      status: 'present',
      marked_by: '99999999-9999-4999-8999-999999999999'
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.data.marked_by, '55555555-5555-4555-8555-555555555555');
});

test('POST /api/announcements stamps posted_by from the authenticated admin', async () => {
  announcementModel.create = async (payload) => ({ id: '99999999-9999-4999-8999-999999999999', ...payload });

  const response = await request(app)
    .post('/api/announcements')
    .set('Authorization', 'Bearer token')
    .send({
      title: 'Ops update',
      content: 'Cutover at 3 PM',
      target_role: 'teacher'
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.data.posted_by, adminAppUser.id);
});

test('GET /api/students/:id/grades blocks students from accessing another student record', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: 'aaaaaaa1-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
    role: 'student'
  };

  accessService.ensureStudentOwnsRecord = async () => {
    throw new HttpError(403, 'Students can only access their own records');
  };
  gradeModel.getByStudentId = async () => {
    throw new Error('should not be called');
  };

  const response = await request(app)
    .get('/api/students/bbbbbbb2-bbbb-4bbb-8bbb-bbbbbbbbbbb2/grades')
    .set('Authorization', 'Bearer token');

  assert.equal(response.status, 403);
  assert.match(response.body.message, /own records/i);
});

test('GET /api/users returns controller data for admins', async () => {
  userModel.getAll = async () => [
    { id: 'user-1', full_name: 'Admin One', email: 'admin1@example.com', role: 'admin' }
  ];

  const response = await request(app).get('/api/users').set('Authorization', 'Bearer token');

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.data.length, 1);
});

test('POST /api/users provisions a Supabase auth account and application user row', async () => {
  supabaseAdmin.auth.admin.createUser = async (payload) => {
    assert.equal(payload.email, 'teacher2@example.com');
    assert.equal(payload.password, 'Teacher123!');
    assert.equal(payload.email_confirm, true);
    assert.deepEqual(payload.user_metadata, { full_name: 'Teacher Two', role: 'teacher' });
    return {
      data: { user: { id: 'auth-user-2', email: payload.email } },
      error: null
    };
  };
  userModel.create = async (payload) => ({ id: 'app-user-2', ...payload });

  const response = await request(app)
    .post('/api/users')
    .set('Authorization', 'Bearer token')
    .send({
      full_name: 'Teacher Two',
      email: 'teacher2@example.com',
      role: 'teacher',
      password: 'Teacher123!'
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.data.auth_user_id, 'auth-user-2');
  assert.equal(response.body.data.email, 'teacher2@example.com');
  assert.equal(response.body.data.role, 'teacher');
});

test('POST /api/users rolls back auth provisioning when application user insert fails', async () => {
  let rollbackUserId = null;

  supabaseAdmin.auth.admin.createUser = async () => ({
    data: { user: { id: 'auth-user-rollback', email: 'student2@example.com' } },
    error: null
  });
  supabaseAdmin.auth.admin.deleteUser = async (authUserId) => {
    rollbackUserId = authUserId;
    return { data: { user: null }, error: null };
  };
  userModel.create = async () => {
    const error = new Error('duplicate');
    error.code = '23505';
    throw error;
  };

  const response = await request(app)
    .post('/api/users')
    .set('Authorization', 'Bearer token')
    .send({
      full_name: 'Student Two',
      email: 'student2@example.com',
      role: 'student',
      password: 'Student123!'
    });

  assert.equal(response.status, 409);
  assert.equal(rollbackUserId, 'auth-user-rollback');
});

test('GET /api/classes returns only teacher-scoped classes', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: 'ddddddd1-dddd-4ddd-8ddd-ddddddddddd1',
    role: 'teacher'
  };

  accessService.getTeacherProfile = async () => ({ id: 'teacher-profile-1' });
  accessService.getTeacherClassIds = async () => ['class-1'];
  classModel.getByIds = async (ids) => [
    { id: ids[0], class_name: 'Grade 6A', academic_year: '2026-2027' }
  ];

  const response = await request(app).get('/api/classes').set('Authorization', 'Bearer token');

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);
  assert.equal(response.body.data[0].id, 'class-1');
});

test('GET /api/classes returns only student-enrolled classes', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: 'eeeeeee1-eeee-4eee-8eee-eeeeeeeeeee1',
    role: 'student'
  };

  accessService.getStudentProfile = async () => ({ id: 'student-profile-1' });
  accessService.getStudentClassIds = async () => ['class-2'];
  classModel.getByIds = async (ids) => [
    { id: ids[0], class_name: 'Grade 8B', academic_year: '2026-2027' }
  ];

  const response = await request(app).get('/api/classes').set('Authorization', 'Bearer token');

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);
  assert.equal(response.body.data[0].id, 'class-2');
});

test('GET /api/students returns only students from teacher classes', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: 'fffffff1-ffff-4fff-8fff-fffffffffff1',
    role: 'teacher'
  };

  accessService.getTeacherProfile = async () => ({ id: 'teacher-profile-2' });
  accessService.getTeacherClassIds = async () => ['class-3'];
  studentModel.getByClassIds = async (classIds) => [
    { id: 'student-3', user_id: 'user-3', student_code: `STU-${classIds[0]}` }
  ];

  const response = await request(app).get('/api/students').set('Authorization', 'Bearer token');

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);
  assert.equal(response.body.data[0].student_code, 'STU-class-3');
});

test('GET /api/enrollments returns only the current student enrollments', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '11111112-1111-4111-8111-111111111112',
    role: 'student'
  };

  accessService.getStudentProfile = async () => ({ id: 'student-profile-2' });
  enrollmentModel.getByStudentId = async (studentId) => [
    { id: 'enrollment-1', student_id: studentId, class_id: 'class-4' }
  ];

  const response = await request(app).get('/api/enrollments').set('Authorization', 'Bearer token');

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);
  assert.equal(response.body.data[0].student_id, 'student-profile-2');
});

test('GET /api/assignments returns only assignments for student classes', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '22222223-2222-4222-8222-222222222223',
    role: 'student'
  };

  accessService.getStudentProfile = async () => ({ id: 'student-profile-3' });
  accessService.getStudentClassIds = async () => ['class-5'];
  classSubjectModel.getByClassIds = async (classIds) => [
    { id: 'class-subject-5', class_id: classIds[0], subject_id: 'subject-5', teacher_id: 'teacher-5' }
  ];
  assignmentModel.getByClassSubjectIds = async (classSubjectIds) => [
    { id: 'assignment-5', class_subject_id: classSubjectIds[0], title: 'Essay 1' }
  ];

  const response = await request(app).get('/api/assignments').set('Authorization', 'Bearer token');

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);
  assert.equal(response.body.data[0].id, 'assignment-5');
});

test('POST /api/quizzes stamps created_by from the authenticated teacher', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '20202020-2020-4020-8020-202020202020',
    role: 'teacher'
  };

  accessService.getTeacherProfile = async () => ({ id: 'teacher-profile-quiz-1' });
  accessService.ensureTeacherHasClassSubjectAccess = async () => ({ id: 'class-subject-quiz-1' });
  quizModel.create = async (payload) => ({ id: 'quiz-1', ...payload });

  const response = await request(app)
    .post('/api/quizzes')
    .set('Authorization', 'Bearer token')
    .send({
      class_subject_id: '44444445-4444-4444-8444-444444444445',
      title: 'Unit 1 Quiz',
      description: 'Checkpoint',
      available_from: '2026-03-25T08:00:00Z',
      due_date: '2026-03-25T09:00:00Z',
      time_limit_minutes: 20,
      questions: [
        {
          prompt: '2 + 2 = ?',
          options: ['3', '4'],
          correct_option: 1,
          points: 2
        }
      ]
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.data.created_by, 'teacher-profile-quiz-1');
  assert.equal(response.body.data.questions[0].correct_option, 1);
});

test('POST /api/quizzes rejects invalid correct_option values', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '21212121-2121-4121-8121-212121212121',
    role: 'teacher'
  };

  const response = await request(app)
    .post('/api/quizzes')
    .set('Authorization', 'Bearer token')
    .send({
      class_subject_id: '44444445-4444-4444-8444-444444444445',
      title: 'Broken Quiz',
      questions: [
        {
          prompt: '2 + 2 = ?',
          options: ['3', '4'],
          correct_option: 4
        }
      ]
    });

  assert.equal(response.status, 400);
  assert.match(response.body.message, /validation failed/i);
});

test('GET /api/quizzes removes answer keys for student responses', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '23232323-2323-4232-8232-232323232323',
    role: 'student'
  };

  accessService.getStudentProfile = async () => ({ id: 'student-profile-quiz-2' });
  accessService.getStudentClassIds = async () => ['class-quiz-2'];
  classSubjectModel.getByClassIds = async () => [{ id: 'class-subject-quiz-2', class_id: 'class-quiz-2', subject_id: 'subject-quiz-2' }];
  quizModel.getByClassSubjectIds = async () => [
    {
      id: 'quiz-2',
      class_subject_id: 'class-subject-quiz-2',
      title: 'Lesson Check',
      questions: [{ id: 'q-1', prompt: 'Answer', options: ['A', 'B'], correct_option: 1, points: 1, sort_order: 1 }]
    }
  ];

  const response = await request(app).get('/api/quizzes').set('Authorization', 'Bearer token');

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);
  assert.equal(response.body.data[0].questions[0].correct_option, undefined);
});

test('POST /api/quizzes/:id/attempts scores the quiz for the authenticated student', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '24242424-2424-4242-8242-242424242424',
    role: 'student'
  };

  accessService.getStudentProfile = async () => ({ id: 'student-profile-quiz-3' });
  quizModel.getById = async () => ({
    id: 'quiz-3',
    class_subject_id: 'class-subject-quiz-3',
    attempt_limit: 2,
    questions: [
      { id: 'q-1', prompt: '1 + 1', question_type: 'multiple_choice', options: ['1', '2'], correct_option: 1, points: 1 },
      { id: 'q-2', prompt: '2 + 2', question_type: 'multiple_choice', options: ['4', '5'], correct_option: 0, points: 2 }
    ]
  });
  classSubjectModel.getById = async () => ({ id: 'class-subject-quiz-3', class_id: 'class-quiz-3' });
  accessService.ensureStudentBelongsToClass = async () => {};
  quizAttemptModel.getAllByQuizAndStudent = async () => [];
  quizAttemptModel.create = async (payload) => ({ id: 'quiz-attempt-3', ...payload });

  const response = await request(app)
    .post('/api/quizzes/99999992-9999-4999-8999-999999999992/attempts')
    .set('Authorization', 'Bearer token')
    .send({
      answers: [
        { question_id: 'q-1', selected_option: 1 },
        { question_id: 'q-2', selected_option: 0 }
      ]
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.data.student_id, 'student-profile-quiz-3');
  assert.equal(response.body.data.score, 3);
  assert.equal(response.body.data.max_score, 3);
  assert.equal(response.body.data.attempt_number, 1);
});

test('POST /api/quizzes/:id/attempts blocks closed quizzes', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '25252525-2525-4252-8252-252525252525',
    role: 'student'
  };

  accessService.getStudentProfile = async () => ({ id: 'student-profile-quiz-4' });
  quizModel.getById = async () => ({
    id: 'quiz-4',
    class_subject_id: 'class-subject-quiz-4',
    due_date: '2026-03-01T00:00:00Z',
    questions: [{ id: 'q-1', prompt: 'Answer', options: ['A', 'B'], correct_option: 1, points: 1 }]
  });
  classSubjectModel.getById = async () => ({ id: 'class-subject-quiz-4', class_id: 'class-quiz-4' });
  accessService.ensureStudentBelongsToClass = async () => {};

  const response = await request(app)
    .post('/api/quizzes/99999992-9999-4999-8999-999999999992/attempts')
    .set('Authorization', 'Bearer token')
    .send({
      answers: [{ question_id: 'q-1', selected_option: 1 }]
    });

  assert.equal(response.status, 403);
  assert.match(response.body.message, /closed/i);
});

test('GET /api/quiz-attempts returns only teacher-scoped attempts', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '26262626-2626-4262-8262-262626262626',
    role: 'teacher'
  };

  accessService.getTeacherProfile = async () => ({ id: 'teacher-profile-quiz-5' });
  accessService.getTeacherClassSubjects = async () => [{ id: 'class-subject-quiz-5', class_id: 'class-quiz-5' }];
  quizModel.getByClassSubjectIds = async () => [{ id: 'quiz-5', class_subject_id: 'class-subject-quiz-5' }];
  quizAttemptModel.getByQuizIds = async (quizIds) => [{ id: 'quiz-attempt-5', quiz_id: quizIds[0], student_id: 'student-5', score: 4, max_score: 5 }];

  const response = await request(app).get('/api/quiz-attempts').set('Authorization', 'Bearer token');

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);
  assert.equal(response.body.data[0].id, 'quiz-attempt-5');
});

test('POST /api/timetable creates a timetable slot for admin users', async () => {
  timetableEntryModel.create = async (payload) => ({ id: 'timetable-1', ...payload });

  const response = await request(app)
    .post('/api/timetable')
    .set('Authorization', 'Bearer token')
    .send({
      class_subject_id: '10101010-1010-4010-8010-101010101010',
      day_of_week: 2,
      start_time: '08:00',
      end_time: '09:15',
      room: 'Lab 2',
      period_label: 'Period 1'
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.data.day_of_week, 2);
  assert.equal(response.body.data.room, 'Lab 2');
});

test('GET /api/timetable returns only teacher-scoped timetable entries', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '27272727-2727-4272-8272-272727272727',
    role: 'teacher'
  };

  accessService.getTeacherProfile = async () => ({ id: 'teacher-profile-calendar-1' });
  accessService.getTeacherClassSubjects = async () => [{ id: 'class-subject-calendar-1' }];
  timetableEntryModel.getByClassSubjectIds = async (classSubjectIds) => [
    { id: 'timetable-2', class_subject_id: classSubjectIds[0], day_of_week: 1, start_time: '08:00:00', end_time: '09:00:00' }
  ];

  const response = await request(app).get('/api/timetable').set('Authorization', 'Bearer token');

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);
  assert.equal(response.body.data[0].class_subject_id, 'class-subject-calendar-1');
});

test('GET /api/timetable returns only student timetable entries for enrolled classes', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '28282828-2828-4282-8282-282828282828',
    role: 'student'
  };

  accessService.getStudentProfile = async () => ({ id: 'student-profile-calendar-2' });
  accessService.getStudentClassIds = async () => ['class-calendar-2'];
  classSubjectModel.getByClassIds = async () => [{ id: 'class-subject-calendar-2', class_id: 'class-calendar-2' }];
  timetableEntryModel.getByClassSubjectIds = async (classSubjectIds) => [
    { id: 'timetable-3', class_subject_id: classSubjectIds[0], day_of_week: 5, start_time: '10:00:00', end_time: '11:30:00' }
  ];

  const response = await request(app).get('/api/timetable').set('Authorization', 'Bearer token');

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);
  assert.equal(response.body.data[0].day_of_week, 5);
});

test('POST /api/calendar-events stamps created_by from the authenticated admin', async () => {
  calendarEventModel.create = async (payload) => ({ id: 'calendar-event-1', ...payload });

  const response = await request(app)
    .post('/api/calendar-events')
    .set('Authorization', 'Bearer token')
    .send({
      title: 'Midterm Week',
      description: 'Assessment window',
      event_type: 'exam',
      starts_at: '2026-04-20T08:00:00Z',
      ends_at: '2026-04-24T16:00:00Z',
      class_id: '30303030-3030-4030-8030-303030303030',
      target_role: 'student'
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.data.created_by, adminAppUser.id);
  assert.equal(response.body.data.event_type, 'exam');
});

test('GET /api/calendar-events returns only teacher-visible events', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '29292929-2929-4292-8292-292929292929',
    role: 'teacher'
  };

  accessService.getTeacherProfile = async () => ({ id: 'teacher-profile-calendar-3' });
  accessService.getTeacherClassIds = async () => ['class-calendar-3'];
  calendarEventModel.getVisible = async (role, classIds) => {
    assert.equal(role, 'teacher');
    assert.deepEqual(classIds, ['class-calendar-3']);
    return [{ id: 'calendar-event-2', title: 'Staff Briefing', event_type: 'meeting', class_id: null, target_role: 'teacher' }];
  };

  const response = await request(app).get('/api/calendar-events').set('Authorization', 'Bearer token');

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);
  assert.equal(response.body.data[0].target_role, 'teacher');
});

test('GET /api/calendar-events returns only student-visible events', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '30303031-3030-4030-8030-303030303031',
    role: 'student'
  };

  accessService.getStudentProfile = async () => ({ id: 'student-profile-calendar-4' });
  accessService.getStudentClassIds = async () => ['class-calendar-4'];
  calendarEventModel.getVisible = async (role, classIds) => {
    assert.equal(role, 'student');
    assert.deepEqual(classIds, ['class-calendar-4']);
    return [{ id: 'calendar-event-3', title: 'Science Fair', event_type: 'activity', class_id: 'class-calendar-4', target_role: null }];
  };

  const response = await request(app).get('/api/calendar-events').set('Authorization', 'Bearer token');

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);
  assert.equal(response.body.data[0].id, 'calendar-event-3');
});

test('POST /api/assignments stamps created_by from the authenticated teacher', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '33333334-3333-4333-8333-333333333334',
    role: 'teacher'
  };

  accessService.getTeacherProfile = async () => ({ id: 'teacher-profile-3' });
  accessService.ensureTeacherHasClassSubjectAccess = async () => ({ id: 'class-subject-6' });
  assignmentModel.create = async (payload) => ({ id: 'assignment-6', ...payload });

  const response = await request(app)
    .post('/api/assignments')
    .set('Authorization', 'Bearer token')
    .send({
      class_subject_id: '44444445-4444-4444-8444-444444444445',
      title: 'Worksheet',
      description: 'Chapter review',
      created_by: '99999990-9999-4999-8999-999999999990'
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.data.created_by, 'teacher-profile-3');
});

test('POST /api/grades uses the authenticated teacher as graded_by', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '55555556-5555-4555-8555-555555555556',
    role: 'teacher'
  };

  accessService.getTeacherProfile = async () => ({ id: 'teacher-profile-4' });
  accessService.ensureTeacherHasAssignmentAccess = async () => ({
    id: 'assignment-7',
    class_subject_id: 'class-subject-7'
  });
  accessService.ensureTeacherHasClassSubjectAccess = async () => ({
    id: 'class-subject-7',
    class_id: 'class-7'
  });
  accessService.ensureStudentBelongsToClass = async () => {};
  gradeModel.create = async (payload) => ({ id: 'grade-7', ...payload });

  const response = await request(app)
    .post('/api/grades')
    .set('Authorization', 'Bearer token')
    .send({
      assignment_id: '66666667-6666-4666-8666-666666666667',
      student_id: '77777778-7777-4777-8777-777777777778',
      score: 91,
      graded_by: '99999991-9999-4999-8999-999999999991'
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.data.graded_by, 'teacher-profile-4');
});

test('GET /api/announcements scopes teacher visibility by assigned classes', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '88888889-8888-4888-8888-888888888889',
    role: 'teacher'
  };

  accessService.getTeacherProfile = async () => ({ id: 'teacher-profile-5' });
  accessService.getTeacherClassIds = async () => ['class-8', 'class-9'];
  announcementModel.getVisible = async (role, classIds) => {
    assert.equal(role, 'teacher');
    assert.deepEqual(classIds, ['class-8', 'class-9']);
    return [{ id: 'announcement-8', title: 'Staff meeting', target_role: 'teacher' }];
  };

  const response = await request(app).get('/api/announcements').set('Authorization', 'Bearer token');

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);
  assert.equal(response.body.data[0].id, 'announcement-8');
});

test('POST /api/materials stamps created_by from the authenticated teacher', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '98989898-9898-4898-8898-989898989898',
    role: 'teacher'
  };

  accessService.getTeacherProfile = async () => ({ id: 'teacher-profile-6' });
  accessService.ensureTeacherHasClassSubjectAccess = async () => ({ id: 'class-subject-8' });
  materialModel.create = async (payload) => ({ id: 'material-1', ...payload });

  const response = await request(app)
    .post('/api/materials')
    .set('Authorization', 'Bearer token')
    .send({
      class_subject_id: '12345678-1234-4234-8234-123456789012',
      title: 'Week 1 slides',
      description: 'Review notes',
      resource_url: 'https://example.com/slides',
      created_by: '00000000-0000-4000-8000-000000000001'
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.data.created_by, 'teacher-profile-6');
});

test('POST /api/materials accepts multipart uploads and returns uploaded file metadata', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '12121212-1212-4212-8212-121212121212',
    role: 'teacher'
  };

  accessService.getTeacherProfile = async () => ({ id: 'teacher-profile-upload' });
  accessService.ensureTeacherHasClassSubjectAccess = async () => ({ id: 'class-subject-upload' });
  materialModel.create = async (payload) => ({ id: 'material-upload', ...payload });
  storageService.uploadFiles = async (_entityType, entityId, files, appUserId) => {
    assert.equal(entityId, 'material-upload');
    assert.equal(appUserId, currentAppUser.id);
    assert.equal(files.length, 1);
    assert.equal(files[0].originalname, 'lesson-notes.txt');
    return [{ id: 'file-material-1', entity_id: entityId, original_name: files[0].originalname, signed_url: 'https://example.com/material-file' }];
  };

  const response = await request(app)
    .post('/api/materials')
    .set('Authorization', 'Bearer token')
    .field('class_subject_id', '12345678-1234-4234-8234-123456789012')
    .field('title', 'Lesson Notes')
    .attach('files', Buffer.from('teacher material'), 'lesson-notes.txt');

  assert.equal(response.status, 201);
  assert.equal(response.body.data.files.length, 1);
  assert.equal(response.body.data.files[0].original_name, 'lesson-notes.txt');
});

test('GET /api/materials returns only student-visible materials', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '78787878-7878-4878-8878-787878787878',
    role: 'student'
  };

  accessService.getStudentProfile = async () => ({ id: 'student-profile-4' });
  accessService.getStudentClassIds = async () => ['class-10'];
  classSubjectModel.getByClassIds = async () => [{ id: 'class-subject-10', class_id: 'class-10', subject_id: 'subject-10' }];
  materialModel.getByClassSubjectIds = async (classSubjectIds) => [
    { id: 'material-2', class_subject_id: classSubjectIds[0], title: 'Reading pack' }
  ];

  const response = await request(app).get('/api/materials').set('Authorization', 'Bearer token');

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);
  assert.equal(response.body.data[0].id, 'material-2');
});

test('POST /api/submissions creates a submission for the authenticated student', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '67676767-6767-4676-8676-676767676767',
    role: 'student'
  };

  accessService.getStudentProfile = async () => ({ id: 'student-profile-5' });
  assignmentModel.getById = async () => ({ id: 'assignment-9', class_subject_id: 'class-subject-9' });
  classSubjectModel.getById = async () => ({ id: 'class-subject-9', class_id: 'class-11' });
  accessService.ensureStudentBelongsToClass = async () => {};
  submissionModel.getByAssignmentAndStudent = async () => null;
  submissionModel.create = async (payload) => ({ id: 'submission-1', ...payload });

  const response = await request(app)
    .post('/api/submissions')
    .set('Authorization', 'Bearer token')
    .send({
      assignment_id: '99999992-9999-4999-8999-999999999992',
      submission_text: 'Attached in notebook',
      student_id: '00000000-0000-4000-8000-000000000002'
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.data.student_id, 'student-profile-5');
  assert.equal(response.body.data.status, 'submitted');
});

test('POST /api/submissions accepts file-only multipart uploads', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '34343434-3434-4434-8434-343434343434',
    role: 'student'
  };

  accessService.getStudentProfile = async () => ({ id: 'student-profile-upload' });
  assignmentModel.getById = async () => ({ id: 'assignment-upload', class_subject_id: 'class-subject-upload-2' });
  classSubjectModel.getById = async () => ({ id: 'class-subject-upload-2', class_id: 'class-upload-2' });
  accessService.ensureStudentBelongsToClass = async () => {};
  submissionModel.getByAssignmentAndStudent = async () => null;
  submissionModel.create = async (payload) => ({ id: 'submission-upload', ...payload });
  storageService.listFilesByEntity = async () =>
    new Map([
      [
        'submission-upload',
        [{ id: 'file-submission-1', entity_id: 'submission-upload', original_name: 'homework.txt', signed_url: 'https://example.com/submission-file' }]
      ]
    ]);
  storageService.uploadFiles = async (_entityType, entityId, files, appUserId) => {
    assert.equal(entityId, 'submission-upload');
    assert.equal(appUserId, currentAppUser.id);
    assert.equal(files.length, 1);
    return [{ id: 'file-submission-1', entity_id: entityId, original_name: files[0].originalname, signed_url: 'https://example.com/submission-file' }];
  };

  const response = await request(app)
    .post('/api/submissions')
    .set('Authorization', 'Bearer token')
    .field('assignment_id', '99999992-9999-4999-8999-999999999992')
    .attach('files', Buffer.from('student submission'), 'homework.txt');

  assert.equal(response.status, 201);
  assert.equal(response.body.data.files.length, 1);
  assert.equal(response.body.data.files[0].original_name, 'homework.txt');
});

test('GET /api/submissions returns only teacher-scoped submissions', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '56565656-5656-4565-8565-565656565656',
    role: 'teacher'
  };

  accessService.getTeacherProfile = async () => ({ id: 'teacher-profile-7' });
  accessService.getTeacherClassSubjects = async () => [{ id: 'class-subject-11', class_id: 'class-12' }];
  assignmentModel.getByClassSubjectIds = async () => [{ id: 'assignment-10', class_subject_id: 'class-subject-11' }];
  submissionModel.getByAssignmentIds = async (assignmentIds) => [
    { id: 'submission-2', assignment_id: assignmentIds[0], student_id: 'student-10', status: 'submitted' }
  ];

  const response = await request(app).get('/api/submissions').set('Authorization', 'Bearer token');

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);
  assert.equal(response.body.data[0].id, 'submission-2');
});

test('POST /api/quiz-bank creates a reusable teacher question bank entry', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '42424242-4242-4424-8424-424242424242',
    role: 'teacher'
  };

  accessService.getTeacherProfile = async () => ({ id: 'teacher-profile-bank-1' });
  accessService.ensureTeacherHasClassSubjectAccess = async () => ({ id: 'class-subject-bank-1' });
  quizBankQuestionModel.create = async (payload) => ({ id: 'bank-question-1', ...payload });

  const response = await request(app)
    .post('/api/quiz-bank')
    .set('Authorization', 'Bearer token')
    .send({
      class_subject_id: '77777777-1111-4111-8111-777777777777',
      prompt: 'Explain the difference between roots and factors.',
      question_type: 'essay',
      expected_answer: 'Roots solve the equation while factors multiply to form it.',
      default_points: 5
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.data.teacher_id, 'teacher-profile-bank-1');
  assert.equal(response.body.data.correct_option, undefined);
  assert.equal(response.body.data.expected_answer, undefined);
});

test('POST /api/quizzes/:id/attempts blocks students once the attempt limit is reached', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '43434343-4343-4434-8434-434343434343',
    role: 'student'
  };

  accessService.getStudentProfile = async () => ({ id: 'student-profile-quiz-limit' });
  quizModel.getById = async () => ({
    id: 'quiz-limit-1',
    class_subject_id: 'class-subject-quiz-limit',
    attempt_limit: 1,
    questions: [{ id: 'q-limit-1', prompt: '2 + 3', options: ['4', '5'], correct_option: 1, points: 1 }]
  });
  classSubjectModel.getById = async () => ({ id: 'class-subject-quiz-limit', class_id: 'class-quiz-limit' });
  accessService.ensureStudentBelongsToClass = async () => {};
  quizAttemptModel.getAllByQuizAndStudent = async () => [{ id: 'attempt-existing-1', attempt_number: 1 }];

  const response = await request(app)
    .post('/api/quizzes/99999992-9999-4999-8999-999999999992/attempts')
    .set('Authorization', 'Bearer token')
    .send({
      answers: [{ question_id: 'q-limit-1', selected_option: 1 }]
    });

  assert.equal(response.status, 403);
  assert.match(response.body.message, /attempt limit/i);
});

test('PUT /api/quiz-attempts/:id/review applies manual grading for essay answers', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '44444446-4444-4444-8444-444444444446',
    role: 'teacher'
  };

  accessService.getTeacherProfile = async () => ({ id: 'teacher-profile-review-1' });
  quizAttemptModel.getById = async () => ({
    id: 'quiz-attempt-review-1',
    quiz_id: 'quiz-review-1',
    answers: [
      {
        question_id: 'q-review-1',
        question_type: 'essay',
        response_text: 'A quadratic has degree two.',
        auto_score: 0,
        manual_score: 0
      }
    ]
  });
  quizModel.getById = async () => ({
    id: 'quiz-review-1',
    class_subject_id: 'class-subject-review-1',
    questions: [
      {
        id: 'q-review-1',
        question_type: 'essay',
        prompt: 'Define a quadratic equation.',
        points: 5
      }
    ]
  });
  accessService.ensureTeacherHasClassSubjectAccess = async () => ({ id: 'class-subject-review-1' });
  quizAttemptModel.update = async (id, payload) => ({ id, ...payload });

  const response = await request(app)
    .put('/api/quiz-attempts/aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa/review')
    .set('Authorization', 'Bearer token')
    .send({
      reviews: [{ question_id: 'q-review-1', manual_score: 4, review_comment: 'Clear definition' }],
      feedback: 'Strong attempt overall.'
    });

  assert.equal(response.status, 200);
  assert.equal(response.body.data.status, 'graded');
  assert.equal(response.body.data.manual_score, 4);
  assert.equal(response.body.data.score, 4);
  assert.equal(response.body.data.graded_by, 'teacher-profile-review-1');
});

test('POST /api/report-cards generates draft entries from grades, quizzes, and attendance', async () => {
  const classId = '66666666-1111-4111-8111-666666666666';

  accessService.ensureAppUserCanAccessStudent = async () => ({ id: 'student-report-1' });
  accessService.ensureStudentBelongsToClass = async () => {};
  classSubjectModel.getByClassIds = async () => [{ id: 'class-subject-report-1', class_id: classId }];
  assignmentModel.getByClassSubjectIds = async () => [{ id: 'assignment-report-1', class_subject_id: 'class-subject-report-1' }];
  gradeModel.getByStudentId = async () => [{ id: 'grade-report-1', assignment_id: 'assignment-report-1', score: 80 }];
  quizModel.getByClassSubjectIds = async () => [{ id: 'quiz-report-1', class_subject_id: 'class-subject-report-1' }];
  quizAttemptModel.getByStudentId = async () => [{ id: 'attempt-report-1', quiz_id: 'quiz-report-1', attempt_number: 2, score: 45, max_score: 50 }];
  attendanceModel.getByStudentId = async () => [
    { id: 'attendance-report-1', class_id: classId, status: 'present' },
    { id: 'attendance-report-2', class_id: classId, status: 'late' }
  ];
  reportCardModel.getByNaturalKey = async () => null;
  reportCardModel.create = async (payload) => ({ id: 'report-card-1', ...payload });
  reportCardEntryModel.replaceForReportCard = async (reportCardId, entries) =>
    entries.map((entry, index) => ({ id: `report-entry-${index + 1}`, report_card_id: reportCardId, ...entry }));

  const response = await request(app)
    .post('/api/report-cards')
    .set('Authorization', 'Bearer token')
    .send({
      student_id: '55555555-1111-4111-8111-555555555555',
      class_id: classId,
      term_label: 'Term 1',
      academic_year: '2026-2027',
      teacher_comment: 'Consistent progress'
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.data.status, 'draft');
  assert.equal(response.body.data.overall_average, 84);
  assert.equal(response.body.data.attendance_rate, 75);
  assert.equal(response.body.data.entries.length, 1);
  assert.equal(response.body.data.entries[0].letter_grade, 'B');
});

test('GET /api/report-cards/transcript/:studentId returns a student transcript with entries', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '45454545-4545-4454-8454-454545454545',
    role: 'student'
  };

  accessService.ensureAppUserCanAccessStudent = async () => ({ id: 'student-transcript-1' });
  reportCardModel.getByStudentId = async () => [
    {
      id: 'report-card-2',
      student_id: 'student-transcript-1',
      class_id: 'class-transcript-1',
      term_label: 'Term 1',
      academic_year: '2026-2027',
      status: 'published'
    }
  ];
  reportCardEntryModel.getByReportCardIds = async () => [
    {
      id: 'report-entry-2',
      report_card_id: 'report-card-2',
      class_subject_id: 'class-subject-transcript-1',
      overall_score: 91,
      letter_grade: 'A'
    }
  ];

  const response = await request(app)
    .get('/api/report-cards/transcript/77777777-2222-4222-8222-777777777777')
    .set('Authorization', 'Bearer token');

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);
  assert.equal(response.body.data[0].entries.length, 1);
  assert.equal(response.body.data[0].entries[0].letter_grade, 'A');
});

test('GET /api/discussions returns only student-scoped discussion threads', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '46464646-4646-4464-8464-464646464646',
    role: 'student'
  };

  accessService.getStudentProfile = async () => ({ id: 'student-discussion-1' });
  accessService.getStudentClassIds = async () => ['class-discussion-1'];
  classSubjectModel.getByClassIds = async () => [{ id: 'class-subject-discussion-1', class_id: 'class-discussion-1' }];
  discussionThreadModel.getByClassSubjectIds = async (ids) => [
    { id: 'thread-1', class_subject_id: ids[0], title: 'Exam review thread', locked: false }
  ];

  const response = await request(app).get('/api/discussions').set('Authorization', 'Bearer token');

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);
  assert.equal(response.body.data[0].id, 'thread-1');
});

test('POST /api/discussions/:id/messages blocks students from posting to locked threads', async () => {
  currentAppUser = {
    ...adminAppUser,
    id: '47474747-4747-4474-8474-474747474747',
    role: 'student'
  };

  discussionThreadModel.getById = async () => ({
    id: 'thread-locked-1',
    class_subject_id: 'class-subject-discussion-locked',
    locked: true
  });
  accessService.ensureAppUserCanAccessClassSubject = async () => ({ id: 'class-subject-discussion-locked' });
  discussionMessageModel.create = async () => {
    throw new Error('should not be called');
  };

  const response = await request(app)
    .post('/api/discussions/88888888-1111-4111-8111-888888888888/messages')
    .set('Authorization', 'Bearer token')
    .send({ message: 'Can someone explain question 4?' });

  assert.equal(response.status, 403);
  assert.match(response.body.message, /locked/i);
});

// ---------------------------------------------------------------------------
// Authorization regression tests.
//
// These cover the object-level access gaps where a controller spread the generic
// createCrudController handlers and mounted them on routes gated only by a coarse
// requireRole(...). Because schema.sql defines no RLS and every query runs on the
// service-role client, those handlers were the entire authorization story.
// ---------------------------------------------------------------------------

const { invoiceModel: billingInvoiceModel } = await import('../src/modules/billing/invoice.model.js');
const { paymentModel: billingPaymentModel } = await import('../src/modules/billing/payment.model.js');
const { notificationModel: notifModel } = await import('../src/modules/notifications/notification.model.js');
const { leaveRequestModel: leaveModel } = await import('../src/modules/leave-requests/leaveRequest.model.js');
const { directMessageModel: dmModel } = await import('../src/modules/messaging/directMessage.model.js');

const STUDENT_APP_USER = {
  id: 'aaaa1111-1111-4111-8111-aaaaaaaa1111',
  auth_user_id: authUser.id,
  full_name: 'Student User',
  email: 'student@example.com',
  role: 'student'
};

const OTHER_USER_ID = 'bbbb2222-2222-4222-8222-bbbbbbbb2222';

// Applies temporary stubs and always restores them, so these tests stay independent
// of the shared restoreAll() list.
const withStubs = async (stubs, run) => {
  const originalValues = stubs.map(([target, key]) => [target, key, target[key]]);
  stubs.forEach(([target, key, value]) => {
    target[key] = value;
  });
  try {
    return await run();
  } finally {
    originalValues.forEach(([target, key, value]) => {
      target[key] = value;
    });
  }
};

test('GET /api/invoices/:id blocks a student from reading another family invoice', async () => {
  currentAppUser = STUDENT_APP_USER;

  await withStubs(
    [[billingInvoiceModel, 'getById', async () => ({ id: 'inv-1', user_id: OTHER_USER_ID, amount: 500 })]],
    async () => {
      const response = await request(app).get('/api/invoices/inv-1').set('Authorization', 'Bearer token');

      assert.equal(response.status, 403);
      assert.equal(response.body.success, false);
    }
  );
});

test('POST /api/payments rejects a payment against an invoice the caller does not own', async () => {
  currentAppUser = STUDENT_APP_USER;

  let created = false;
  await withStubs(
    [
      [billingInvoiceModel, 'getById', async () => ({ id: 'inv-1', user_id: OTHER_USER_ID, amount: 500 })],
      [billingPaymentModel, 'create', async () => {
        created = true;
        return {};
      }]
    ],
    async () => {
      const response = await request(app)
        .post('/api/payments')
        .set('Authorization', 'Bearer token')
        .send({ invoice_id: 'inv-1', amount: 0.01, payment_method: 'cash', status: 'completed' });

      assert.equal(response.status, 403);
      assert.equal(created, false, 'no payment row may be written for an unowned invoice');
    }
  );
});

test('POST /api/payments forces non-admin payments to pending and ignores client status', async () => {
  currentAppUser = STUDENT_APP_USER;

  // Creating a payment now also reconciles the invoice status, so the stub has to
  // serve the invoices/payments reads that syncInvoiceStatus performs.
  let invoiceStatusWrite = null;
  supabaseAdmin.from = (table) => {
    if (table === 'users') {
      return {
        select() { return this; },
        eq() { return this; },
        async single() {
          return { data: currentAppUser, error: null };
        }
      };
    }

    if (table === 'invoices') {
      return {
        select() { return this; },
        update(payload) {
          invoiceStatusWrite = payload;
          return this;
        },
        eq() { return this; },
        async single() {
          return { data: { id: 'inv-1', amount: 500, status: 'pending' }, error: null };
        },
        async then(resolve) {
          resolve({ data: null, error: null });
        }
      };
    }

    assert.equal(table, 'payments');
    return {
      select() { return this; },
      eq() { return this; },
      async then(resolve) {
        resolve({ data: [], error: null });
      }
    };
  };

  let captured = null;
  await withStubs(
    [
      [billingInvoiceModel, 'getById', async () => ({ id: 'inv-1', user_id: STUDENT_APP_USER.id, amount: 500 })],
      [billingPaymentModel, 'create', async (payload) => {
        captured = payload;
        return { id: 'pay-1', ...payload };
      }]
    ],
    async () => {
      const response = await request(app)
        .post('/api/payments')
        .set('Authorization', 'Bearer token')
        .send({ invoice_id: 'inv-1', amount: 500, payment_method: 'cash', status: 'completed', transaction_id: 'x' });

      assert.equal(response.status, 201);
      assert.equal(captured.status, 'pending');
      assert.equal(invoiceStatusWrite, null, 'a pending payment must not settle the invoice');
    }
  );
});

test('POST /api/payments rejects an amount greater than the invoice total', async () => {
  currentAppUser = STUDENT_APP_USER;

  await withStubs(
    [[billingInvoiceModel, 'getById', async () => ({ id: 'inv-1', user_id: STUDENT_APP_USER.id, amount: 100 })]],
    async () => {
      const response = await request(app)
        .post('/api/payments')
        .set('Authorization', 'Bearer token')
        .send({ invoice_id: 'inv-1', amount: 1000, payment_method: 'cash' });

      assert.equal(response.status, 400);
    }
  );
});

test('GET /api/notifications/:id blocks reading another user notification', async () => {
  currentAppUser = STUDENT_APP_USER;

  await withStubs(
    [[notifModel, 'getById', async () => ({ id: 'n-1', user_id: OTHER_USER_ID, title: 'Private' })]],
    async () => {
      const response = await request(app).get('/api/notifications/n-1').set('Authorization', 'Bearer token');

      assert.equal(response.status, 403);
    }
  );
});

test('PUT /api/notifications/:id lets a recipient flip is_read but nothing else', async () => {
  currentAppUser = STUDENT_APP_USER;

  let captured = null;
  await withStubs(
    [
      [notifModel, 'getById', async () => ({ id: 'n-1', user_id: STUDENT_APP_USER.id })],
      [notifModel, 'update', async (id, payload) => {
        captured = payload;
        return { id, ...payload };
      }]
    ],
    async () => {
      const response = await request(app)
        .put('/api/notifications/n-1')
        .set('Authorization', 'Bearer token')
        .send({ is_read: true, user_id: OTHER_USER_ID, title: 'rewritten' });

      assert.equal(response.status, 200);
      assert.deepEqual(captured, { is_read: true });
    }
  );
});

test('POST /api/leave-requests ignores a client-supplied user_id and status', async () => {
  currentAppUser = STUDENT_APP_USER;

  let captured = null;
  await withStubs(
    [[leaveModel, 'create', async (payload) => {
      captured = payload;
      return { id: 'lr-1', ...payload };
    }]],
    async () => {
      const response = await request(app)
        .post('/api/leave-requests')
        .set('Authorization', 'Bearer token')
        .send({
          user_id: OTHER_USER_ID,
          start_date: '2026-09-01',
          end_date: '2026-09-05',
          reason: 'family trip',
          status: 'approved'
        });

      assert.equal(response.status, 201);
      assert.equal(captured.user_id, STUDENT_APP_USER.id, 'leave must be attributed to the caller');
      assert.equal(captured.status, 'pending', 'a requester may not self-approve');
    }
  );
});

test('DELETE /api/leave-requests/:id blocks deleting another family request', async () => {
  currentAppUser = STUDENT_APP_USER;

  let removed = false;
  await withStubs(
    [
      [leaveModel, 'getById', async () => ({ id: 'lr-1', user_id: OTHER_USER_ID, student_id: null })],
      [leaveModel, 'remove', async () => {
        removed = true;
        return {};
      }]
    ],
    async () => {
      const response = await request(app).delete('/api/leave-requests/lr-1').set('Authorization', 'Bearer token');

      assert.equal(response.status, 403);
      assert.equal(removed, false);
    }
  );
});

test('GET /api/direct-messages/:id blocks a non-participant', async () => {
  currentAppUser = STUDENT_APP_USER;

  supabaseAdmin.from = (table) => {
    if (table === 'users') {
      return {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        async single() {
          return { data: currentAppUser, error: null };
        }
      };
    }

    assert.equal(table, 'conversation_participants');
    return {
      select() {
        return this;
      },
      eq() {
        return this;
      },
      async maybeSingle() {
        return { data: null, error: null };
      }
    };
  };

  await withStubs(
    [[dmModel, 'getById', async () => ({ id: 'dm-1', conversation_id: 'conv-1', body: 'private' })]],
    async () => {
      const response = await request(app).get('/api/direct-messages/dm-1').set('Authorization', 'Bearer token');

      assert.equal(response.status, 403);
    }
  );
});

test('GET /api/analytics/monthly-revenue is admin-only', async () => {
  currentAppUser = {
    id: 'cccc3333-3333-4333-8333-cccccccc3333',
    auth_user_id: authUser.id,
    full_name: 'Teacher User',
    email: 'teacher@example.com',
    role: 'teacher'
  };

  const response = await request(app).get('/api/analytics/monthly-revenue').set('Authorization', 'Bearer token');

  assert.equal(response.status, 403);
});

// ---------------------------------------------------------------------------
// Data-integrity and correctness regressions from the whole-project audit.
// ---------------------------------------------------------------------------

const { scoreQuizAttempt, applyManualReview } = await import('../src/modules/quizzes/quiz.service.js');
const { filterRows: filterRowsUtil } = await import('../src/shared/utils/filterRows.js');
const { mapPaginatedRows } = await import('../src/shared/utils/pagination.js');
const { clearResponseCache, responseCache } = await import('../src/shared/middlewares/responseCache.middleware.js');

test('scoreQuizAttempt ignores a client-supplied auto_score', () => {
  const questions = [
    { id: 'q1', question_type: 'essay', points: 10 },
    { id: 'q2', question_type: 'multiple_choice', points: 5, correct_option: 1 }
  ];

  const result = scoreQuizAttempt(questions, [
    { question_id: 'q1', response_text: 'hi', auto_score: 500, manual_score: 400 },
    { question_id: 'q2', selected_option: 0, auto_score: 999 }
  ]);

  assert.equal(result.answers[0].auto_score, 0);
  assert.equal(result.answers[0].manual_score, 0);
  assert.equal(result.answers[1].auto_score, 0, 'a wrong multiple-choice answer scores nothing');
  assert.equal(result.autoScore, 0);
  assert.equal(result.totalScore, 0);
});

test('applyManualReview clamps a stored auto_score to the question points', () => {
  const questions = [{ id: 'q1', question_type: 'essay', points: 10 }];
  // Simulates an attempt row poisoned before the submit-time fix landed.
  const storedAnswers = [{ question_id: 'q1', question_type: 'essay', auto_score: 500, manual_score: 0 }];

  const result = applyManualReview(questions, storedAnswers, [{ question_id: 'q1', manual_score: 5 }]);

  assert.equal(result.autoScore, 10, 'auto score cannot exceed the question points');
  assert.equal(result.totalScore, 15);
  assert.ok(result.totalScore <= result.maxScore + 10);
});

test('filterRows ignores pagination keys instead of treating them as columns', () => {
  const rows = [{ id: 'a', class_id: 'c1' }, { id: 'b', class_id: 'c2' }];

  assert.equal(filterRowsUtil(rows, { page: '1', limit: '10' }).length, 2);
  assert.equal(filterRowsUtil(rows, { page: '1', class_id: 'c1' }).length, 1);
});

test('mapPaginatedRows transforms rows inside a {rows, meta} envelope', async () => {
  const envelope = { rows: [{ id: 'a' }], meta: { page: 1, total: 1 } };
  const mapped = await mapPaginatedRows(envelope, (rows) => rows.map((row) => ({ ...row, files: [] })));

  assert.deepEqual(mapped.meta, { page: 1, total: 1 });
  assert.deepEqual(mapped.rows, [{ id: 'a', files: [] }]);

  const bare = await mapPaginatedRows([{ id: 'b' }], (rows) => rows.map((row) => ({ ...row, files: [] })));
  assert.deepEqual(bare, [{ id: 'b', files: [] }]);
});

test('responseCache evicts a cached collection when a row beneath it is mutated', async () => {
  const express = (await import('express')).default;

  clearResponseCache();
  const previousEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'development';

  const harness = express();
  harness.use(express.json());
  harness.use(responseCache({ ttlMs: 10_000, maxEntries: 100 }));

  let name = 'old';
  harness.get('/api/users', (req, res) => res.json({ success: true, data: { name } }));
  harness.put('/api/users/u1', (req, res) => {
    name = 'new';
    res.json({ success: true });
  });

  const first = await request(harness).get('/api/users').set('Authorization', 'Bearer cache-test');
  assert.equal(first.body.data.name, 'old');
  assert.equal(first.headers['x-cache'], 'MISS');

  await request(harness).put('/api/users/u1').set('Authorization', 'Bearer cache-test').send({});

  const second = await request(harness).get('/api/users').set('Authorization', 'Bearer cache-test');
  assert.equal(second.body.data.name, 'new', 'the collection must be refetched after a row mutation');

  process.env.NODE_ENV = previousEnv;
  clearResponseCache();
});

test('errorHandler withholds stack traces unless NODE_ENV is explicitly development or test', async () => {
  const { errorHandler } = await import('../src/shared/middlewares/error.middleware.js');

  const captured = {};
  const res = {
    status(code) {
      captured.code = code;
      return this;
    },
    json(payload) {
      captured.payload = payload;
      return this;
    }
  };

  const previous = process.env.NODE_ENV;
  try {
    delete process.env.NODE_ENV;
    errorHandler(Object.assign(new Error('boom'), { stack: 'SECRET STACK' }), {}, res, () => {});
    assert.equal(captured.payload.stack, undefined, 'an unset NODE_ENV must not leak internals');

    process.env.NODE_ENV = 'production';
    errorHandler(Object.assign(new Error('boom'), { stack: 'SECRET STACK' }), {}, res, () => {});
    assert.equal(captured.payload.stack, undefined);

    process.env.NODE_ENV = 'development';
    errorHandler(Object.assign(new Error('boom'), { stack: 'SECRET STACK' }), {}, res, () => {});
    assert.equal(captured.payload.stack, 'SECRET STACK');
  } finally {
    if (previous === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previous;
    }
  }
});

test('supabase resilientFetch retries reads but never replays a write', async () => {
  const { resilientFetch } = await import('../src/shared/config/supabaseClient.js');
  const originalFetch = globalThis.fetch;

  try {
    let calls = 0;
    globalThis.fetch = async () => {
      calls += 1;
      return { status: 503, ok: false };
    };

    await resilientFetch('https://example.test/rows', { method: 'GET' });
    assert.equal(calls, 3, 'a failed read is retried twice');

    calls = 0;
    await resilientFetch('https://example.test/rows', { method: 'POST' });
    assert.equal(calls, 1, 'a write is never replayed: it may already have been committed');

    calls = 0;
    await resilientFetch('https://example.test/rows', { method: 'PATCH' });
    assert.equal(calls, 1);

    calls = 0;
    await resilientFetch('https://example.test/rows', { method: 'DELETE' });
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('audit middleware records the real resource, not "unknown"', async () => {
  const express = (await import('express')).default;
  const { auditMiddleware } = await import('../src/shared/middlewares/audit.middleware.js');
  const { auditLogService } = await import('../src/modules/audit-logs/auditLog.service.js');

  const previousEnv = process.env.NODE_ENV;
  const originalLog = auditLogService.log;
  const logged = [];

  try {
    process.env.NODE_ENV = 'development';
    auditLogService.log = async (payload) => {
      logged.push(payload);
    };

    const harness = express();
    harness.use(express.json());
    harness.use(auditMiddleware);

    // Mirrors app.js: the routers are mounted, so req.url loses the prefix during dispatch.
    const studentRouter = express.Router();
    studentRouter.delete('/:id', (req, res) => res.json({ success: true }));
    harness.use('/api/students', studentRouter);

    await request(harness).delete('/api/students/abc-123');
    await new Promise((resolve) => setImmediate(resolve));

    assert.equal(logged.length, 1);
    assert.equal(logged[0].resource, 'students');
    assert.equal(logged[0].resource_id, 'abc-123');
    assert.equal(logged[0].path, '/api/students/abc-123');
  } finally {
    auditLogService.log = originalLog;
    process.env.NODE_ENV = previousEnv;
  }
});

test('PUT /api/leave-requests/:id stores a reviewer note without touching the reason', async () => {
  let captured = null;

  await withStubs(
    [
      [leaveModel, 'getById', async () => ({
        id: 'lr-1',
        user_id: OTHER_USER_ID,
        student_id: null,
        reason: 'hospital admission for appendicitis',
        start_date: '2026-09-01',
        end_date: '2026-09-05'
      })],
      [leaveModel, 'update', async (id, payload) => {
        captured = payload;
        return { id, ...payload };
      }]
    ],
    async () => {
      const response = await request(app)
        .put('/api/leave-requests/lr-1')
        .set('Authorization', 'Bearer token')
        .send({ status: 'rejected', review_comment: 'Insufficient documentation', reason: 'overwritten!' });

      assert.equal(response.status, 200);
      assert.equal(captured.review_comment, 'Insufficient documentation');
      assert.equal(captured.reason, undefined, "the requester's reason is not writable on review");
      assert.equal(captured.status, 'rejected');
    }
  );
});

test('GET /api/parents/:parentId/students is mounted for admins', async () => {
  const { studentParentModel } = await import('../src/modules/parents/studentParent.model.js');

  await withStubs(
    [[studentParentModel, 'getStudentsByParentId', async () => [{ id: 'stu-1', relationship_type: 'guardian' }]]],
    async () => {
      const response = await request(app)
        .get('/api/parents/parent-1/students')
        .set('Authorization', 'Bearer token');

      assert.equal(response.status, 200);
      assert.deepEqual(response.body.data, [{ id: 'stu-1', relationship_type: 'guardian' }]);
    }
  );
});

test('generated OpenAPI spec documents the scoped billing and review contracts', async () => {
  const { generateOpenApiSpec } = await import('../src/shared/docs/openapi.js');
  const spec = generateOpenApiSpec(app);

  // The reviewer note must be the only writable field beside status.
  assert.deepEqual(Object.keys(spec.components.schemas.LeaveRequestUpdateRequest.properties), [
    'status',
    'review_comment'
  ]);
  assert.ok(spec.components.schemas.LeaveRequest.properties.review_comment);

  // Documented payment example must not advertise a status a non-admin cannot set.
  const paymentExample = spec.paths['/api/payments'].post.requestBody.content['application/json'].example;
  assert.equal(paymentExample.status, undefined);

  assert.match(spec.paths['/api/analytics/monthly-revenue'].get.description, /Admin only/);
  assert.ok(spec.paths['/api/parents/{parentId}/students'], 'the new admin route is discoverable');
});

test('GET /api/leave-requests pages a teacher list that merges own and student requests', async () => {
  const { accessService } = await import('../src/shared/access/access.service.js');
  const { enrollmentModel: enrollments } = await import('../src/modules/enrollments/enrollment.model.js');

  const row = (id) => ({ id, status: 'pending' });
  const own = [row('own-1'), row('shared')];

  await withStubs(
    [
      [accessService, 'getTeacherProfile', async () => ({ id: 'teacher-1' })],
      [accessService, 'getTeacherClassIds', async () => ['class-1']],
      [enrollments, 'getByClassIds', async () => [{ student_id: 'stu-1' }]],
      // Same contract as the real model: an envelope only when page and limit are present.
      [leaveModel, 'getAll', async ({ page, limit }) => (page && limit ? { rows: own, meta: {} } : own)],
      [leaveModel, 'getByStudentIds', async () => [row('shared'), row('stu-a'), row('stu-b')]]
    ],
    async () => {
      currentAppUser = { ...STUDENT_APP_USER, role: 'teacher' };
      const get = (query) => request(app).get(`/api/leave-requests${query}`).set('Authorization', 'Bearer token');

      const paged = await get('?page=2&limit=3');
      assert.equal(paged.status, 200);
      assert.deepEqual(paged.body.data.rows.map((item) => item.id), ['stu-b']);
      assert.deepEqual(paged.body.data.meta, { page: 2, limit: 3, total: 4, totalPages: 2 });

      const all = await get('');
      assert.deepEqual(all.body.data.map((item) => item.id), ['own-1', 'shared', 'stu-a', 'stu-b']);
    }
  );
});
