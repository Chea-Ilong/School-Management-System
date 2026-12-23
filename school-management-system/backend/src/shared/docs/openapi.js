import listEndpoints from 'express-list-endpoints';

const NO_AUTH_PATHS = new Set([
  '/api/health',
  '/api/auth/login',
  '/api/openapi.json'
]);

const METHOD_WITH_BODY = new Set(['post', 'put', 'patch']);
const METHODS_WITH_OPTIONAL_BODY = new Set(['post']);

const RESOURCE_SCHEMA_BY_SEGMENT = {
  users: 'User',
  students: 'Student',
  teachers: 'Teacher',
  classes: 'Class',
  subjects: 'Subject',
  'class-subjects': 'ClassSubject',
  enrollments: 'Enrollment',
  attendance: 'Attendance',
  assignments: 'Assignment',
  grades: 'Grade',
  announcements: 'Announcement',
  materials: 'Material',
  submissions: 'Submission',
  quizzes: 'Quiz',
  'quiz-attempts': 'QuizAttempt',
  'quiz-bank': 'QuizBankQuestion',
  timetable: 'TimetableEntry',
  'calendar-events': 'CalendarEvent',
  'report-cards': 'ReportCard',
  discussions: 'DiscussionThread',
  parents: 'Parent',
  invoices: 'Invoice',
  payments: 'Payment',
  'direct-messages': 'DirectMessage',
  'leave-requests': 'LeaveRequest',
  notifications: 'Notification',
  analytics: 'AnalyticsPoint',
  assets: 'Asset',
  auth: 'AuthSession'
};

const REQUEST_SCHEMA_OVERRIDES = {
  'POST /api/auth/login': 'LoginRequest',
  'POST /api/users': 'UserCreateRequest',
  'PUT /api/users/{id}': 'UserUpdateRequest',
  'POST /api/students': 'StudentCreateRequest',
  'PUT /api/students/{id}': 'StudentUpdateRequest',
  'POST /api/teachers': 'TeacherCreateRequest',
  'PUT /api/teachers/{id}': 'TeacherUpdateRequest',
  'POST /api/parents': 'ParentCreateRequest',
  'POST /api/classes': 'ClassCreateRequest',
  'PUT /api/classes/{id}': 'ClassUpdateRequest',
  'POST /api/subjects': 'SubjectCreateRequest',
  'PUT /api/subjects/{id}': 'SubjectUpdateRequest',
  'POST /api/class-subjects': 'ClassSubjectCreateRequest',
  'PUT /api/class-subjects/{id}': 'ClassSubjectUpdateRequest',
  'POST /api/enrollments': 'EnrollmentCreateRequest',
  'POST /api/attendance': 'AttendanceCreateRequest',
  'PUT /api/attendance/{id}': 'AttendanceUpdateRequest',
  'POST /api/assignments': 'AssignmentCreateRequest',
  'PUT /api/assignments/{id}': 'AssignmentUpdateRequest',
  'POST /api/grades': 'GradeCreateRequest',
  'PUT /api/grades/{id}': 'GradeUpdateRequest',
  'POST /api/announcements': 'AnnouncementCreateRequest',
  'PUT /api/announcements/{id}': 'AnnouncementUpdateRequest',
  'POST /api/materials': 'MaterialCreateRequest',
  'POST /api/submissions': 'SubmissionCreateRequest',
  'POST /api/quizzes': 'QuizCreateRequest',
  'POST /api/quizzes/{id}/attempts': 'QuizSubmitAttemptRequest',
  'POST /api/quiz-bank': 'QuizBankQuestionCreateRequest',
  'PUT /api/quiz-attempts/{id}/review': 'QuizAttemptReviewRequest',
  'POST /api/timetable': 'TimetableEntryCreateRequest',
  'PUT /api/timetable/{id}': 'TimetableEntryUpdateRequest',
  'POST /api/calendar-events': 'CalendarEventCreateRequest',
  'PUT /api/calendar-events/{id}': 'CalendarEventUpdateRequest',
  'POST /api/report-cards': 'ReportCardGenerateRequest',
  'PUT /api/report-cards/{id}/publish': 'ReportCardPublishRequest',
  'POST /api/discussions': 'DiscussionThreadCreateRequest',
  'POST /api/discussions/{id}/messages': 'DiscussionMessageCreateRequest',
  'PUT /api/discussions/{id}/lock': 'DiscussionLockRequest',
  'POST /api/invoices/admin': 'InvoiceCreateRequest',
  'PUT /api/invoices/admin/{id}': 'InvoiceUpdateRequest',
  'POST /api/payments': 'PaymentCreateRequest',
  'POST /api/payments/admin': 'PaymentCreateRequest',
  'PUT /api/payments/admin/{id}': 'PaymentUpdateRequest',
  'POST /api/direct-messages': 'DirectMessageCreateRequest',
  'PUT /api/direct-messages/{id}': 'DirectMessageUpdateRequest',
  'POST /api/leave-requests': 'LeaveRequestCreateRequest',
  'PUT /api/leave-requests/{id}': 'LeaveRequestUpdateRequest',
  'POST /api/notifications': 'NotificationCreateRequest',
  'PUT /api/notifications/{id}': 'NotificationUpdateRequest',
  'POST /api/assets': 'AssetCreateRequest',
  'PUT /api/assets/{id}': 'AssetUpdateRequest',
  'POST /api/assets/{id}/assign': 'AssetAssignRequest'
};

const RESPONSE_SCHEMA_OVERRIDES = {
  'POST /api/auth/login': 'AuthSession',
  'POST /api/auth/logout': 'MessageResponse',
  'GET /api/auth/me': 'User',
  'GET /api/health': 'HealthStatus',
  'GET /api/openapi.json': 'OpenApiDocument',
  'GET /api/analytics/attendance-trends': 'AnalyticsPoint',
  'GET /api/analytics/grade-distributions': 'AnalyticsPoint',
  'GET /api/analytics/monthly-revenue': 'AnalyticsPoint',
  'GET /api/direct-messages/contacts': 'User',
  'GET /api/parents/{parentId}/students': 'Student',
  'GET /api/report-cards/transcript/{studentId}': 'ReportCard'
};

const MULTIPART_REQUEST_SCHEMA_OVERRIDES = {
  'POST /api/materials': 'MaterialCreateMultipartRequest',
  'POST /api/submissions': 'SubmissionCreateMultipartRequest'
};

const SCHEMA_EXAMPLES = {
  User: {
    id: '11111111-1111-4111-8111-111111111111',
    full_name: 'Alex Carter',
    email: 'alex.carter@school.local',
    role: 'teacher'
  },
  Student: {
    id: '22222222-2222-4222-8222-222222222222',
    user_id: '33333333-3333-4333-8333-333333333333',
    student_code: 'STU-1001',
    date_of_birth: '2012-05-20',
    phone: '+1-555-1010'
  },
  Class: {
    id: '44444444-4444-4444-8444-444444444444',
    class_name: 'Grade 8 - A',
    grade_level: '8',
    academic_year: '2026-2027'
  },
  Subject: {
    id: '45454545-4545-4545-8545-454545454545',
    subject_name: 'Science',
    subject_code: 'SCI-8'
  },
  ClassSubject: {
    id: '66666666-6666-4666-8666-666666666666',
    class_id: '44444444-4444-4444-8444-444444444444',
    subject_id: '45454545-4545-4545-8545-454545454545',
    teacher_id: '56565656-5656-4656-8656-565656565656'
  },
  Enrollment: {
    id: '57575757-5757-4757-8757-575757575757',
    student_id: '22222222-2222-4222-8222-222222222222',
    class_id: '44444444-4444-4444-8444-444444444444'
  },
  Attendance: {
    id: '58585858-5858-4858-8858-585858585858',
    student_id: '22222222-2222-4222-8222-222222222222',
    class_id: '44444444-4444-4444-8444-444444444444',
    date: '2026-03-31',
    status: 'present'
  },
  Assignment: {
    id: '55555555-5555-4555-8555-555555555555',
    class_subject_id: '66666666-6666-4666-8666-666666666666',
    title: 'Algebra Worksheet 1',
    due_date: '2026-04-10T23:59:59.000Z'
  },
  Grade: {
    id: '59595959-5959-4959-8959-595959595959',
    assignment_id: '55555555-5555-4555-8555-555555555555',
    student_id: '22222222-2222-4222-8222-222222222222',
    score: 92,
    feedback: 'Clear work and correct final answers.'
  },
  Announcement: {
    id: '60606060-6060-4060-8060-606060606060',
    title: 'Parent Meeting',
    content: 'Parent meeting starts at 4 PM in room 201.',
    target_role: 'student'
  },
  UploadedFile: {
    id: '61616161-6161-4161-8161-616161616161',
    entity_type: 'material',
    entity_id: '62626262-6262-4262-8262-626262626262',
    bucket_name: 'class-materials',
    storage_path: 'materials/chapter-1.pdf',
    original_name: 'chapter-1.pdf',
    mime_type: 'application/pdf',
    file_size: 245760,
    signed_url: 'https://project.supabase.co/storage/v1/object/sign/class-materials/materials/chapter-1.pdf?token=...'
  },
  Material: {
    id: '62626262-6262-4262-8262-626262626262',
    class_subject_id: '66666666-6666-4666-8666-666666666666',
    title: 'Chapter 1 Notes',
    description: 'Reading material for next class.',
    resource_url: 'https://example.com/materials/chapter-1',
    files: [
      {
        id: '61616161-6161-4161-8161-616161616161',
        original_name: 'chapter-1.pdf',
        storage_path: 'materials/chapter-1.pdf',
        signed_url: 'https://project.supabase.co/storage/v1/object/sign/class-materials/materials/chapter-1.pdf?token=...'
      }
    ]
  },
  Submission: {
    id: '63636363-6363-4363-8363-636363636363',
    assignment_id: '55555555-5555-4555-8555-555555555555',
    student_id: '22222222-2222-4222-8222-222222222222',
    submission_text: 'My completed chapter summary is attached.',
    status: 'submitted',
    submitted_at: '2026-04-09T09:30:00.000Z',
    files: [
      {
        id: '64646464-6464-4464-8464-646464646464',
        original_name: 'chapter-summary.pdf',
        storage_path: 'submissions/chapter-summary.pdf',
        signed_url: 'https://project.supabase.co/storage/v1/object/sign/school-submissions/submissions/chapter-summary.pdf?token=...'
      }
    ]
  },
  Quiz: {
    id: '77777777-7777-4777-8777-777777777777',
    title: 'Science Quiz 1',
    attempt_limit: 1,
    questions: [{ question_id: 'q1', prompt: 'Water formula?', question_type: 'multiple_choice' }]
  },
  QuizAttempt: {
    id: '78787878-7878-4878-8878-787878787878',
    quiz_id: '77777777-7777-4777-8777-777777777777',
    student_id: '22222222-2222-4222-8222-222222222222',
    attempt_number: 1,
    answers: [{ question_id: 'q1', selected_option: 0 }],
    status: 'graded',
    score: 5,
    max_score: 5
  },
  QuizBankQuestion: {
    id: '79797979-7979-4979-8979-797979797979',
    teacher_id: '56565656-5656-4656-8656-565656565656',
    class_subject_id: '66666666-6666-4666-8666-666666666666',
    prompt: 'Water formula?',
    question_type: 'multiple_choice',
    options: ['H2O', 'CO2'],
    correct_option: 0,
    default_points: 5
  },
  TimetableEntry: {
    id: '80808080-8080-4080-8080-808080808080',
    class_subject_id: '66666666-6666-4666-8666-666666666666',
    day_of_week: 1,
    start_time: '08:30:00',
    end_time: '09:30:00',
    room: '201',
    period_label: 'Period 1'
  },
  CalendarEvent: {
    id: '81818181-8181-4181-8181-818181818181',
    title: 'Science Midterm',
    event_type: 'exam',
    starts_at: '2026-04-15T09:00:00.000Z',
    ends_at: '2026-04-15T10:30:00.000Z',
    location: 'Room 201'
  },
  ReportCard: {
    id: '82828282-8282-4282-8282-828282828282',
    student_id: '22222222-2222-4222-8222-222222222222',
    class_id: '44444444-4444-4444-8444-444444444444',
    term_label: 'Term 1',
    academic_year: '2026-2027',
    status: 'draft',
    overall_average: 88.5,
    attendance_rate: 96.2,
    entries: [
      {
        class_subject_id: '66666666-6666-4666-8666-666666666666',
        overall_score: 91,
        letter_grade: 'A'
      }
    ]
  },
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
  },
  Invoice: {
    id: '88888888-8888-4888-8888-888888888888',
    user_id: '99999999-9999-4999-8999-999999999999',
    title: 'Term 1 Tuition',
    amount: 1200,
    status: 'pending',
    due_date: '2026-04-30'
  },
  Payment: {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    invoice_id: '88888888-8888-4888-8888-888888888888',
    amount: 1200,
    payment_method: 'card',
    status: 'completed'
  },
  DirectMessage: {
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    conversation_id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    sender_id: '11111111-1111-4111-8111-111111111111',
    receiver_id: '99999999-9999-4999-8999-999999999999',
    message_body: 'Hello, please review today homework.',
    is_read: false
  },
  LeaveRequest: {
    id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    user_id: '99999999-9999-4999-8999-999999999999',
    start_date: '2026-04-03',
    end_date: '2026-04-05',
    reason: 'Medical leave',
    status: 'pending'
  },
  Notification: {
    id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    user_id: '99999999-9999-4999-8999-999999999999',
    title: 'New Grade Posted',
    message: 'Your science grade is now available.',
    type: 'academic',
    is_read: false
  },
  Asset: {
    id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
    name: 'Chromebook 14',
    asset_type: 'laptop',
    status: 'available'
  },
  AnalyticsPoint: {
    label: '2026-03',
    value: 87.5,
    group: 'attendance'
  }
};

const REQUEST_EXAMPLES_BY_SCHEMA = {
  LoginRequest: { email: 'admin@school.local', password: 'Admin123!' },
  UserCreateRequest: { full_name: 'Mia Hayes', email: 'mia.hayes@school.local', password: 'SecurePass123', role: 'teacher' },
  UserUpdateRequest: { full_name: 'Mia Hayes', role: 'teacher' },
  StudentCreateRequest: { user_id: '33333333-3333-4333-8333-333333333333', student_code: 'STU-1009', date_of_birth: '2012-09-18' },
  StudentUpdateRequest: { student_code: 'STU-1009', phone: '+1-555-2000' },
  TeacherCreateRequest: { user_id: '11111111-1111-4111-8111-111111111111', teacher_code: 'TCH-2001', specialization: 'Science', phone: '+1-555-3030' },
  TeacherUpdateRequest: { specialization: 'Integrated Science', phone: '+1-555-3031' },
  ParentCreateRequest: { user_id: '99999999-9999-4999-8999-999999999999', phone: '+1-555-4040' },
  ClassCreateRequest: { class_name: 'Grade 8 - A', grade_level: '8', academic_year: '2026-2027' },
  ClassUpdateRequest: { class_name: 'Grade 8 - B', grade_level: '8', academic_year: '2026-2027' },
  SubjectCreateRequest: { subject_name: 'Science', subject_code: 'SCI-8' },
  SubjectUpdateRequest: { subject_name: 'Integrated Science', subject_code: 'SCI-8' },
  ClassSubjectCreateRequest: {
    class_id: '44444444-4444-4444-8444-444444444444',
    subject_id: '45454545-4545-4545-8545-454545454545',
    teacher_id: '56565656-5656-4656-8656-565656565656'
  },
  ClassSubjectUpdateRequest: { teacher_id: '56565656-5656-4656-8656-565656565656' },
  EnrollmentCreateRequest: { student_id: '22222222-2222-4222-8222-222222222222', class_id: '44444444-4444-4444-8444-444444444444' },
  AttendanceCreateRequest: { student_id: '22222222-2222-4222-8222-222222222222', class_id: '44444444-4444-4444-8444-444444444444', date: '2026-03-31', status: 'present' },
  AttendanceUpdateRequest: { status: 'late' },
  AssignmentCreateRequest: { class_subject_id: '66666666-6666-4666-8666-666666666666', title: 'Chapter Summary', description: 'Submit one page summary' },
  AssignmentUpdateRequest: { title: 'Chapter 1 Summary', due_date: '2026-04-10T23:59:59.000Z' },
  GradeCreateRequest: { assignment_id: '55555555-5555-4555-8555-555555555555', student_id: '22222222-2222-4222-8222-222222222222', score: 92, feedback: 'Clear work.' },
  GradeUpdateRequest: { score: 95, feedback: 'Updated after review.' },
  AnnouncementCreateRequest: { title: 'Parent Meeting', content: 'Parent meeting starts at 4 PM in room 201.', target_role: 'student' },
  AnnouncementUpdateRequest: { title: 'Parent Meeting Updated', content: 'Meeting moved to room 203.' },
  MaterialCreateRequest: {
    class_subject_id: '66666666-6666-4666-8666-666666666666',
    title: 'Chapter 1 Notes',
    description: 'Reading material for next class.',
    resource_url: 'https://example.com/materials/chapter-1'
  },
  // `files` is intentionally absent: it carries binary file parts, which cannot be
  // represented in a JSON example. Attach files through the schema's file pickers.
  MaterialCreateMultipartRequest: {
    class_subject_id: '66666666-6666-4666-8666-666666666666',
    title: 'Chapter 1 Notes',
    description: 'Reading material for next class.'
  },
  SubmissionCreateRequest: {
    assignment_id: '55555555-5555-4555-8555-555555555555',
    submission_text: 'My completed chapter summary is attached.'
  },
  SubmissionCreateMultipartRequest: {
    assignment_id: '55555555-5555-4555-8555-555555555555',
    submission_text: 'My completed chapter summary is attached.'
  },
  QuizCreateRequest: {
    class_subject_id: '66666666-6666-4666-8666-666666666666',
    title: 'Science Quiz 2',
    attempt_limit: 2,
    questions: [{ prompt: 'Water formula?', question_type: 'multiple_choice', options: ['H2O', 'CO2'], correct_option: 0, points: 5 }]
  },
  QuizSubmitAttemptRequest: { answers: [{ question_id: 'q1', selected_option: 0 }] },
  QuizBankQuestionCreateRequest: {
    class_subject_id: '66666666-6666-4666-8666-666666666666',
    prompt: 'Water formula?',
    question_type: 'multiple_choice',
    options: ['H2O', 'CO2'],
    correct_option: 0,
    default_points: 5
  },
  QuizAttemptReviewRequest: { reviews: [{ question_id: 'q2', manual_score: 4, review_comment: 'Good explanation.' }], feedback: 'Reviewed by teacher.' },
  TimetableEntryCreateRequest: {
    class_subject_id: '66666666-6666-4666-8666-666666666666',
    day_of_week: 1,
    start_time: '08:30:00',
    end_time: '09:30:00',
    room: '201',
    period_label: 'Period 1'
  },
  TimetableEntryUpdateRequest: { room: '203', period_label: 'Period 2' },
  CalendarEventCreateRequest: {
    title: 'Science Midterm',
    event_type: 'exam',
    starts_at: '2026-04-15T09:00:00.000Z',
    ends_at: '2026-04-15T10:30:00.000Z',
    location: 'Room 201'
  },
  CalendarEventUpdateRequest: { location: 'Room 203' },
  ReportCardGenerateRequest: {
    student_id: '22222222-2222-4222-8222-222222222222',
    class_id: '44444444-4444-4444-8444-444444444444',
    term_label: 'Term 1',
    academic_year: '2026-2027',
    teacher_comment: 'Strong progress this term.'
  },
  ReportCardPublishRequest: { admin_comment: 'Approved for parent portal.' },
  DiscussionThreadCreateRequest: {
    class_subject_id: '66666666-6666-4666-8666-666666666666',
    title: 'Chapter 1 Questions',
    body: 'Post your questions before Friday.'
  },
  DiscussionMessageCreateRequest: { message: 'Can you explain question 3 again?' },
  DiscussionLockRequest: { locked: true },
  InvoiceCreateRequest: { user_id: '99999999-9999-4999-8999-999999999999', title: 'Term 2 Tuition', amount: 1300, due_date: '2026-05-30' },
  InvoiceUpdateRequest: { status: 'paid' },
  PaymentCreateRequest: { invoice_id: '88888888-8888-4888-8888-888888888888', amount: 1300, payment_method: 'card', transaction_id: 'txn_12345' },
  PaymentUpdateRequest: { status: 'completed', transaction_id: 'txn_12345' },
  DirectMessageCreateRequest: { receiver_id: '99999999-9999-4999-8999-999999999999', message_body: 'Please check class announcement.' },
  DirectMessageUpdateRequest: { is_read: true },
  LeaveRequestCreateRequest: { student_id: '22222222-2222-4222-8222-222222222222', start_date: '2026-04-03', end_date: '2026-04-05', reason: 'Medical leave' },
  LeaveRequestUpdateRequest: { status: 'rejected', review_comment: 'Insufficient documentation.' },
  NotificationCreateRequest: { user_id: '99999999-9999-4999-8999-999999999999', title: 'Fee Reminder', message: 'Invoice due next week', type: 'billing' },
  NotificationUpdateRequest: { is_read: true },
  AssetCreateRequest: { name: 'Dell Latitude 5400', asset_type: 'laptop', serial_number: 'DL5400-7788' },
  AssetUpdateRequest: { status: 'maintenance', description: 'Battery replacement required.' },
  AssetAssignRequest: { user_id: '99999999-9999-4999-8999-999999999999', assignment_date: '2026-03-31T10:00:00.000Z' }
};

const RESPONSE_EXAMPLES_BY_OPERATION = {
  'POST /api/auth/login': { token: 'eyJhbGciOi...sample', user: SCHEMA_EXAMPLES.User },
  'GET /api/health': { status: 'ok' },
  'GET /api/analytics/attendance-trends': [SCHEMA_EXAMPLES.AnalyticsPoint],
  'GET /api/analytics/grade-distributions': [{ label: 'A', value: 12 }, { label: 'B', value: 18 }],
  'GET /api/analytics/monthly-revenue': [{ label: '2026-01', value: 4500 }, { label: '2026-02', value: 5100 }],
  'GET /api/direct-messages/contacts': [SCHEMA_EXAMPLES.User],
  'GET /api/parents/{parentId}/students': [{ ...SCHEMA_EXAMPLES.Student, relationship_type: 'guardian' }],
  'POST /api/users': SCHEMA_EXAMPLES.User,
  'POST /api/students': SCHEMA_EXAMPLES.Student,
  'POST /api/classes': SCHEMA_EXAMPLES.Class,
  'POST /api/subjects': SCHEMA_EXAMPLES.Subject,
  'POST /api/class-subjects': SCHEMA_EXAMPLES.ClassSubject,
  'POST /api/enrollments': SCHEMA_EXAMPLES.Enrollment,
  'POST /api/attendance': SCHEMA_EXAMPLES.Attendance,
  'POST /api/assignments': SCHEMA_EXAMPLES.Assignment,
  'POST /api/grades': SCHEMA_EXAMPLES.Grade,
  'POST /api/announcements': SCHEMA_EXAMPLES.Announcement,
  'POST /api/materials': SCHEMA_EXAMPLES.Material,
  'POST /api/submissions': SCHEMA_EXAMPLES.Submission,
  'POST /api/quizzes': SCHEMA_EXAMPLES.Quiz,
  'POST /api/quizzes/{id}/attempts': SCHEMA_EXAMPLES.QuizAttempt,
  'POST /api/quiz-bank': SCHEMA_EXAMPLES.QuizBankQuestion,
  'PUT /api/quiz-attempts/{id}/review': SCHEMA_EXAMPLES.QuizAttempt,
  'POST /api/timetable': SCHEMA_EXAMPLES.TimetableEntry,
  'POST /api/calendar-events': SCHEMA_EXAMPLES.CalendarEvent,
  'POST /api/report-cards': SCHEMA_EXAMPLES.ReportCard,
  'PUT /api/report-cards/{id}/publish': { ...SCHEMA_EXAMPLES.ReportCard, status: 'published', published_at: '2026-04-20T08:00:00.000Z' },
  'POST /api/discussions': SCHEMA_EXAMPLES.DiscussionThread,
  'POST /api/discussions/{id}/messages': SCHEMA_EXAMPLES.DiscussionMessage,
  'PUT /api/discussions/{id}/lock': { ...SCHEMA_EXAMPLES.DiscussionThread, locked: true },
  'POST /api/payments/admin': SCHEMA_EXAMPLES.Payment,
  'POST /api/invoices/admin': SCHEMA_EXAMPLES.Invoice,
  'POST /api/direct-messages': SCHEMA_EXAMPLES.DirectMessage,
  'POST /api/leave-requests': SCHEMA_EXAMPLES.LeaveRequest,
  'POST /api/assets': SCHEMA_EXAMPLES.Asset,
  'POST /api/assets/{id}/assign': {
    id: 'abababab-abab-4bab-8bab-abababababab',
    asset_id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
    user_id: '99999999-9999-4999-8999-999999999999',
    status: 'active'
  }
};

const DEV_DOC_DESCRIPTION = `Development documentation for the School Management backend.

Local workflow:
1. Start the backend with \`npm run dev\`.
2. Open \`/api/docs\`.
3. Run \`POST /api/auth/login\` with a seeded user.
4. Click **Authorize** and paste the raw token only — Swagger UI adds the \`Bearer \` prefix itself, so including it yields \`Bearer Bearer <token>\` and a 401 on every route.
5. Use **Try it out** to exercise routes.

Response envelope:
- Successful responses return \`{ success: true, data, message? }\`.
- Paginated list endpoints (those given both \`page\` and \`limit\`) nest the page inside \`data\` as \`{ rows, meta }\`; there is no top-level \`meta\`. Without both query params a list endpoint returns a bare array in \`data\`.
- Errors return \`{ success: false, message, data? }\`. Validation failures list the offending fields under \`data\` as \`[{ field, message }]\`; there is no \`errors\` field.

Development notes:
- Routes are discovered from the mounted Express app, so new route files appear here after they are mounted in \`src/app.js\`.
- Request bodies, examples, and schemas are maintained in \`src/docs/openapi.js\`.
- Protected routes require Supabase JWT bearer auth unless explicitly marked public.`;

const TAG_DESCRIPTIONS = {
  Analytics: 'Aggregated dashboard metrics for attendance, grades, revenue, enrollments, assignments, quizzes, and student performance.',
  Announcements: 'School-wide, role-targeted, and class-targeted announcements.',
  Assets: 'Inventory assets and asset assignment workflows.',
  Assignments: 'Teacher-created assignments and student-visible assignment lists.',
  Attendance: 'Attendance creation, updates, and role-scoped attendance retrieval.',
  'Audit Logs': 'Admin audit trail for API actions.',
  Auth: 'Login, logout, current user, and profile endpoints.',
  'Calendar Events': 'School calendar events and role-scoped event visibility.',
  Classes: 'Class records and class metadata.',
  'Class Subjects': 'Class, subject, and teacher assignments.',
  'Direct Messages': 'One-to-one messaging, contact lists, and conversation threads.',
  Discussions: 'Class discussion threads, replies, and lock controls.',
  Enrollments: 'Student enrollment records.',
  Grades: 'Grade creation, updates, and scoped grade retrieval.',
  Invoices: 'Admin and parent invoice workflows.',
  'Leave Requests': 'Student/parent/teacher leave request workflows.',
  Materials: 'Learning material metadata and file uploads.',
  Notifications: 'User notifications and read state.',
  Parents: 'Parent profiles and parent-child portal data.',
  Payments: 'Admin and parent payment workflows.',
  'Quiz Attempts': 'Submitted quiz attempts and manual review.',
  'Quiz Bank': 'Reusable teacher quiz question bank.',
  Quizzes: 'Quiz creation, listing, details, and student attempts.',
  'Report Cards': 'Report generation, publishing, and transcript retrieval.',
  Students: 'Student profiles plus student attendance and grade subresources.',
  Subjects: 'Subject records.',
  Submissions: 'Student assignment submissions and file uploads.',
  Teachers: 'Teacher profiles.',
  Timetable: 'Class timetable entries.',
  Users: 'Admin-managed application users.'
};

// Exact method+path notes, consulted before ROLE_NOTES_BY_PREFIX. Prefix matching
// alone cannot distinguish a role-scoped read from an admin-only write on the same
// path, so any resource whose methods differ in role needs entries here.
const ROLE_NOTES_BY_OPERATION = {
  'GET /api/analytics/monthly-revenue': 'Admin only: school-wide revenue has no class dimension to scope by.',
  'GET /api/invoices': 'Admin, parent, student and teacher roles. Non-admins only ever see invoices billed to their own account; a parent also sees their linked children.',
  'GET /api/invoices/{id}': 'Admin, parent, student and teacher roles, restricted to invoices in the caller\'s own billing scope.',
  'GET /api/payments': 'Admin, parent, student and teacher roles, restricted to payments against invoices in the caller\'s own billing scope.',
  'GET /api/payments/{id}': 'Admin, parent, student and teacher roles, restricted to the caller\'s own billing scope.',
  'POST /api/payments': 'Admin, parent, student and teacher roles. The invoice must belong to the caller, the amount may not exceed the invoice total, and any non-admin payment is recorded as pending.',
  'GET /api/notifications/{id}': 'The recipient of the notification, or an admin.',
  'PUT /api/notifications/{id}': 'The recipient may only flip is_read; an admin may edit any field.',
  'DELETE /api/notifications/{id}': 'The recipient of the notification, or an admin.',
  'GET /api/direct-messages/{id}': 'Participants of the conversation only.',
  'PUT /api/direct-messages/{id}': 'Participants only, and only to set read state.',
  'DELETE /api/direct-messages/{id}': 'Participants of the conversation only.',
  'GET /api/leave-requests': 'Admin sees all; parent and student see their own; a teacher sees their own plus those of students in their assigned classes.',
  'POST /api/leave-requests': 'Admin, parent, student and teacher roles. A parent may file for a linked child and a student for themselves; user_id and status are ignored for non-admins.',
  'GET /api/leave-requests/{id}': 'The requester, a parent of the named student, or an admin.',
  'DELETE /api/leave-requests/{id}': 'The requester, a parent of the named student, or an admin.',
  'GET /api/parents/{parentId}/students': 'Admin only: the students linked to the named parent.',
  'GET /api/students': 'Admin and teacher roles; teachers only see students enrolled in their assigned classes.',
  'POST /api/students': 'Admin only.',
  'PUT /api/students/{id}': 'Admin only.',
  'DELETE /api/students/{id}': 'Admin only.',
  'GET /api/students/{id}': 'Admin, teacher, and student roles; teachers are limited to their own classes and students to their own record.',
  'GET /api/students/{id}/attendance': 'Admin, teacher, and student roles; teachers are limited to their own classes and students to their own record.',
  'GET /api/students/{id}/grades': 'Admin, teacher, and student roles; teachers are limited to their own classes and students to their own record.',
  'GET /api/teachers': 'Admin only.',
  'POST /api/teachers': 'Admin only.',
  'PUT /api/teachers/{id}': 'Admin only.',
  'DELETE /api/teachers/{id}': 'Admin only.',
  'GET /api/teachers/{id}': 'Admin and teacher roles.'
};

const ROLE_NOTES_BY_PREFIX = [
  ['/api/auth/login', 'Public: no bearer token required.'],
  ['/api/health', 'Public: no bearer token required.'],
  ['/api/openapi.json', 'Public: no bearer token required.'],
  ['/api/users', 'Admin only.'],
  ['/api/audit-logs', 'Admin only.'],
  ['/api/assets', 'Admin only.'],
  ['/api/analytics', 'Admin and teacher roles.'],
  ['/api/parents/students', 'Parent and admin roles. Parent responses are scoped to linked students.'],
  ['/api/parents', 'Admin routes for parent profile management, plus parent/admin child portal routes.'],
  ['/api/invoices/admin', 'Admin only.'],
  ['/api/invoices/parent', 'Parent only.'],
  ['/api/payments/admin', 'Admin only.'],
  ['/api/payments/parent', 'Parent only.'],
  ['/api/direct-messages', 'Admin, parent, student, and teacher roles.'],
  ['/api/leave-requests', 'Admin, parent, student, and teacher roles; updates are admin-controlled.'],
  ['/api/notifications', 'Admin, parent, student, and teacher roles; creation is admin-only.'],
  ['/api/quiz-bank', 'Teacher only.'],
  ['/api/quizzes/{id}/attempts', 'Student only.'],
  ['/api/quizzes', 'Admin, teacher, and student roles; creation is teacher-only.'],
  ['/api/quiz-attempts', 'Admin, teacher, and student roles; review is teacher-only.'],
  ['/api/report-cards', 'Admin, teacher, and student roles; generation and publish are admin-only.'],
  ['/api/materials', 'Admin, teacher, and student roles; creation is teacher-only.'],
  ['/api/submissions', 'Admin, teacher, and student roles; creation is student-only.'],
  ['/api/assignments', 'Admin, teacher, and student roles; creation is teacher-only.'],
  ['/api/attendance', 'Admin and teacher roles; creation is teacher-only.'],
  ['/api/grades', 'Admin and teacher roles; creation is teacher-only.'],
  ['/api/classes', 'Admin, teacher, and student roles; writes are admin-only.'],
  ['/api/subjects', 'Admin, teacher, and student roles; writes are admin-only.'],
  ['/api/class-subjects', 'Admin, teacher, and student roles; writes are admin-only.'],
  ['/api/enrollments', 'Admin, teacher, and student roles; writes are admin-only.'],
  ['/api/calendar-events', 'Admin, teacher, and student roles; writes are admin-only.'],
  ['/api/timetable', 'Admin, teacher, and student roles; writes are admin-only.'],
  ['/api/announcements', 'Admin, teacher, and student roles; writes are admin-only.'],
  ['/api/discussions', 'Admin, teacher, and student roles; lock control is admin/teacher only.'],
  ['/api/students', 'Role-scoped: admin manages student records; teacher and student access is limited to their own classes or record.'],
  ['/api/teachers', 'Admin manages teacher records; teacher access is read-only.']
];

function toOpenApiPath(expressPath) {
  return expressPath.replace(/:([A-Za-z0-9_]+)/g, '{$1}');
}

function getPathParameters(path) {
  const matches = path.match(/\{([A-Za-z0-9_]+)\}/g) ?? [];
  return matches.map((entry) => {
    const name = entry.slice(1, -1);
    return {
      name,
      in: 'path',
      required: true,
      schema: { type: 'string' },
      description: `Path parameter: ${name}`
    };
  });
}

function getTagFromPath(path) {
  const segments = path.split('/').filter(Boolean);
  if (segments.length < 2) {
    return 'system';
  }
  if (segments[0] === 'api') {
    return segments[1].replace(/-/g, ' ');
  }
  return segments[0].replace(/-/g, ' ');
}

function toTitleCase(value) {
  return value
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function toPascalCase(value) {
  return value
    .replace(/[{}]/g, '')
    .split(/[^A-Za-z0-9]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

function buildOperationId(method, openApiPath) {
  return `${method.toLowerCase()}${toPascalCase(openApiPath)}`;
}

function buildSuccessSchema(dataSchema) {
  return {
    allOf: [
      { $ref: '#/components/schemas/ApiSuccessBase' },
      {
        type: 'object',
        properties: {
          data: dataSchema
        }
      }
    ]
  };
}

function buildArraySchema(schemaName) {
  return {
    type: 'array',
    items: { $ref: `#/components/schemas/${schemaName}` }
  };
}

function buildQueryParams(method, path) {
  if (method !== 'get') {
    return [];
  }

  if (path.includes('{')) {
    return [];
  }

  if (path === '/api/health' || path === '/api/openapi.json') {
    return [];
  }

  return [
    {
      name: 'page',
      in: 'query',
      required: false,
      schema: { type: 'integer', minimum: 1, default: 1 },
      description: 'Page number for paginated list endpoints'
    },
    {
      name: 'limit',
      in: 'query',
      required: false,
      schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
      description: 'Maximum number of records returned'
    },
    {
      name: 'sortBy',
      in: 'query',
      required: false,
      schema: { type: 'string' },
      description: 'Sort field'
    },
    {
      name: 'sortOrder',
      in: 'query',
      required: false,
      schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' },
      description: 'Sort direction'
    },
    {
      name: 'search',
      in: 'query',
      required: false,
      schema: { type: 'string' },
      description: 'Text search term when supported by the endpoint'
    }
  ];
}

function inferResourceSchema(path) {
  const segments = path.split('/').filter(Boolean);
  const resourceSegment = segments[1];
  return RESOURCE_SCHEMA_BY_SEGMENT[resourceSegment] ?? 'GenericRecord';
}

function getResponseDataSchema(method, path) {
  const exactKey = `${method.toUpperCase()} ${path}`;
  const override = RESPONSE_SCHEMA_OVERRIDES[exactKey];

  if (path === '/api/openapi.json') {
    return { $ref: '#/components/schemas/OpenApiDocument' };
  }

  if (override) {
    if (path.startsWith('/api/analytics/')) {
      return buildArraySchema(override);
    }
    return { $ref: `#/components/schemas/${override}` };
  }

  const resourceSchema = inferResourceSchema(path);

  if (method === 'delete') {
    return { $ref: '#/components/schemas/MessageResponse' };
  }

  if (method === 'get' && !path.includes('{')) {
    return buildArraySchema(resourceSchema);
  }

  if (path.includes('/attempts') && method === 'post') {
    return { $ref: '#/components/schemas/QuizAttempt' };
  }

  if (path.endsWith('/publish') && method === 'put') {
    return { $ref: '#/components/schemas/ReportCard' };
  }

  if (path.endsWith('/lock') && method === 'put') {
    return { $ref: '#/components/schemas/DiscussionThread' };
  }

  if (path.endsWith('/assign') && method === 'post') {
    return { $ref: '#/components/schemas/Asset' };
  }

  return { $ref: `#/components/schemas/${resourceSchema}` };
}

function getDefaultDataExample(method, path) {
  const resourceSchema = inferResourceSchema(path);
  const itemExample = SCHEMA_EXAMPLES[resourceSchema] ?? { id: 'sample-id' };

  if (method === 'get' && !path.includes('{')) {
    return [itemExample];
  }

  if (method === 'delete') {
    return { message: 'Deleted successfully' };
  }

  return itemExample;
}

function getResponseDataExample(method, path) {
  const key = `${method.toUpperCase()} ${path}`;
  return RESPONSE_EXAMPLES_BY_OPERATION[key] ?? getDefaultDataExample(method, path);
}

function getRequestBody(method, path) {
  if (!METHOD_WITH_BODY.has(method)) {
    return null;
  }

  const exactKey = `${method.toUpperCase()} ${path}`;
  const requestSchemaName = REQUEST_SCHEMA_OVERRIDES[exactKey] ?? 'GenericRecord';
  const required = !METHODS_WITH_OPTIONAL_BODY.has(method) || exactKey !== 'POST /api/auth/logout';
  const multipartSchemaName = MULTIPART_REQUEST_SCHEMA_OVERRIDES[exactKey];
  const jsonExample = REQUEST_EXAMPLES_BY_SCHEMA[requestSchemaName];
  const multipartExample = REQUEST_EXAMPLES_BY_SCHEMA[multipartSchemaName];

  const content = {
    'application/json': {
      schema: {
        $ref: `#/components/schemas/${requestSchemaName}`
      },
      ...(jsonExample ? { example: jsonExample } : {})
    }
  };

  if (multipartSchemaName) {
    content['multipart/form-data'] = {
      schema: {
        $ref: `#/components/schemas/${multipartSchemaName}`
      },
      ...(multipartExample ? { example: multipartExample } : {})
    };
  }

  return {
    required,
    content
  };
}

function buildSummary(method, path, tag) {
  const domain = toTitleCase(tag);

  if (path === '/api/health') {
    return 'Health check';
  }
  if (path === '/api/openapi.json') {
    return 'OpenAPI specification';
  }

  if (method === 'get' && !path.includes('{')) {
    return `List ${domain}`;
  }
  if (method === 'get' && path.includes('{')) {
    return `Get ${domain} by ID`;
  }
  if (method === 'post') {
    return `Create ${domain}`;
  }
  if (method === 'put' || method === 'patch') {
    return `Update ${domain}`;
  }
  if (method === 'delete') {
    return `Delete ${domain}`;
  }

  return `${method.toUpperCase()} ${path}`;
}

function buildDescription(method, path) {
  const docsKey = `${method.toUpperCase()} ${path}`;
  const roleNote =
    ROLE_NOTES_BY_OPERATION[docsKey] ?? ROLE_NOTES_BY_PREFIX.find(([prefix]) => path.startsWith(prefix))?.[1];
  const notes = roleNote ? `\n\nDevelopment access: ${roleNote}` : '';

  if (docsKey === 'POST /api/auth/login') {
    return `Authenticate user credentials and return a session token with role context.${notes}`;
  }
  if (docsKey === 'GET /api/auth/me') {
    return `Return current authenticated user profile and role metadata.${notes}`;
  }
  if (path.startsWith('/api/analytics/')) {
    return `Return aggregated metrics for analytics dashboards.${notes}`;
  }
  if (path.endsWith('/attempts')) {
    return `Submit a quiz attempt for scoring and persistence.${notes}`;
  }
  if (path.endsWith('/review')) {
    return `Apply manual review updates to a quiz attempt.${notes}`;
  }
  if (path.endsWith('/publish')) {
    return `Publish a generated report card.${notes}`;
  }
  if (path.endsWith('/assign')) {
    return `Assign an asset to a user/student record.${notes}`;
  }

  return `Auto-generated documentation entry for ${method.toUpperCase()} ${path}.${notes}`;
}

function buildResponses(method, path) {
  const dataSchema = getResponseDataSchema(method, path);
  const responseDataExample = getResponseDataExample(method, path);

  if (path === '/api/openapi.json') {
    return {
      200: {
        description: 'OpenAPI JSON document',
        content: {
          'application/json': {
            schema: dataSchema
          }
        }
      }
    };
  }

  const successStatus = method === 'post' ? 201 : 200;

  return {
    [successStatus]: {
      description: successStatus === 201 ? 'Created' : 'Successful response',
      content: {
        'application/json': {
          schema: buildSuccessSchema(dataSchema),
          example: {
            success: true,
            data: responseDataExample
          }
        }
      }
    },
    400: {
      description: 'Bad request',
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/ApiError'
          }
        }
      }
    },
    401: {
      description: 'Unauthorized',
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/ApiError'
          }
        }
      }
    },
    403: {
      description: 'Forbidden',
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/ApiError'
          }
        }
      }
    },
    404: {
      description: 'Not found',
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/ApiError'
          }
        }
      }
    },
    429: {
      description: 'Rate limit exceeded',
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/ApiError'
          }
        }
      }
    },
    500: {
      description: 'Server error',
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/ApiError'
          }
        }
      }
    }
  };
}

function buildOperation(method, openApiPath, tag) {
  const operation = {
    tags: [toTitleCase(tag)],
    operationId: buildOperationId(method, openApiPath),
    summary: buildSummary(method, openApiPath, tag),
    description: buildDescription(method, openApiPath),
    parameters: [...getPathParameters(openApiPath), ...buildQueryParams(method, openApiPath)],
    responses: buildResponses(method, openApiPath)
  };

  if (!NO_AUTH_PATHS.has(openApiPath)) {
    operation.security = [{ bearerAuth: [] }];
  }

  const requestBody = getRequestBody(method, openApiPath);
  if (requestBody) {
    operation.requestBody = requestBody;
  }

  return operation;
}

function buildSchemas() {
  const genericId = {
    type: 'string',
    format: 'uuid',
    example: '11111111-1111-4111-8111-111111111111'
  };

  const genericRecord = {
    type: 'object',
    additionalProperties: true
  };

  const dateField = { type: 'string', format: 'date', example: '2026-03-31' };
  const dateTimeField = { type: 'string', format: 'date-time', example: '2026-03-31T10:00:00.000Z' };

  const roleEnum = ['admin', 'teacher', 'student', 'parent'];
  // announcements.target_role and calendar_events.target_role carry a CHECK
  // constraint that excludes 'parent' (db/schema.sql:206,277).
  const targetRoleEnum = ['admin', 'teacher', 'student'];
  const statusAttendanceEnum = ['present', 'absent', 'late', 'excused'];
  const invoiceStatusEnum = ['pending', 'paid', 'cancelled', 'overdue'];
  const paymentMethodEnum = ['card', 'bank_transfer', 'cash', 'stripe', 'paypal'];
  const paymentStatusEnum = ['pending', 'completed', 'failed'];

  const paginationMeta = {
    type: 'object',
    properties: {
      page: { type: 'integer', example: 1 },
      limit: { type: 'integer', example: 20 },
      total: { type: 'integer', example: 120 },
      nextCursor: { type: 'string', nullable: true }
    }
  };

  return {
    ApiSuccessBase: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string' },
        meta: paginationMeta
      },
      required: ['success']
    },
    ApiError: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Validation failed' },
        errors: {
          type: 'array',
          items: { type: 'object', additionalProperties: true }
        }
      },
      required: ['success', 'message']
    },
    GenericRecord: genericRecord,
    MessageResponse: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Operation completed successfully' }
      }
    },
    OpenApiDocument: {
      type: 'object',
      additionalProperties: true
    },
    HealthStatus: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'ok' }
      }
    },

    User: {
      type: 'object',
      properties: {
        id: genericId,
        auth_user_id: genericId,
        full_name: { type: 'string' },
        email: { type: 'string', format: 'email' },
        role: { type: 'string', enum: roleEnum },
        created_at: dateTimeField
      }
    },
    Student: {
      type: 'object',
      properties: {
        id: genericId,
        user_id: genericId,
        student_code: { type: 'string' },
        date_of_birth: dateField,
        gender: { type: 'string', nullable: true },
        phone: { type: 'string', nullable: true },
        address: { type: 'string', nullable: true },
        created_at: dateTimeField
      }
    },
    Teacher: {
      type: 'object',
      properties: {
        id: genericId,
        user_id: genericId,
        teacher_code: { type: 'string' },
        specialization: { type: 'string', nullable: true },
        phone: { type: 'string', nullable: true },
        created_at: dateTimeField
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
    Class: {
      type: 'object',
      properties: {
        id: genericId,
        class_name: { type: 'string' },
        grade_level: { type: 'string', nullable: true },
        section: { type: 'string', nullable: true },
        academic_year: { type: 'string' },
        homeroom_teacher_id: { ...genericId, nullable: true },
        created_at: dateTimeField
      }
    },
    Subject: {
      type: 'object',
      properties: {
        id: genericId,
        subject_name: { type: 'string' },
        subject_code: { type: 'string' },
        created_at: dateTimeField
      }
    },
    ClassSubject: {
      type: 'object',
      properties: {
        id: genericId,
        class_id: genericId,
        subject_id: genericId,
        teacher_id: genericId,
        created_at: dateTimeField
      }
    },
    Enrollment: {
      type: 'object',
      properties: {
        id: genericId,
        student_id: genericId,
        class_id: genericId,
        enrolled_at: dateTimeField
      }
    },
    Attendance: {
      type: 'object',
      properties: {
        id: genericId,
        student_id: genericId,
        class_id: genericId,
        date: dateField,
        status: { type: 'string', enum: statusAttendanceEnum },
        marked_by: { ...genericId, nullable: true },
        created_at: dateTimeField
      }
    },
    Assignment: {
      type: 'object',
      properties: {
        id: genericId,
        class_subject_id: genericId,
        title: { type: 'string' },
        description: { type: 'string', nullable: true },
        due_date: { ...dateTimeField, nullable: true },
        created_by: { ...genericId, nullable: true },
        created_at: dateTimeField
      }
    },
    Grade: {
      type: 'object',
      properties: {
        id: genericId,
        assignment_id: genericId,
        student_id: genericId,
        score: { type: 'number', format: 'float' },
        feedback: { type: 'string', nullable: true },
        graded_by: { ...genericId, nullable: true },
        created_at: dateTimeField
      }
    },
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
    Material: {
      type: 'object',
      properties: {
        id: genericId,
        class_subject_id: genericId,
        title: { type: 'string' },
        description: { type: 'string', nullable: true },
        resource_url: { type: 'string', nullable: true },
        created_by: { ...genericId, nullable: true },
        created_at: dateTimeField,
        files: {
          type: 'array',
          items: { $ref: '#/components/schemas/UploadedFile' }
        }
      }
    },
    Submission: {
      type: 'object',
      properties: {
        id: genericId,
        assignment_id: genericId,
        student_id: genericId,
        submission_text: { type: 'string', nullable: true },
        submission_url: { type: 'string', nullable: true },
        status: { type: 'string', enum: ['submitted', 'returned'] },
        submitted_at: dateTimeField,
        files: {
          type: 'array',
          items: { $ref: '#/components/schemas/UploadedFile' }
        }
      }
    },
    UploadedFile: {
      type: 'object',
      properties: {
        id: genericId,
        entity_type: { type: 'string', enum: ['material', 'submission'] },
        entity_id: genericId,
        bucket_name: { type: 'string' },
        storage_path: { type: 'string' },
        original_name: { type: 'string' },
        mime_type: { type: 'string', nullable: true },
        file_size: { type: 'integer', format: 'int64', nullable: true },
        uploaded_by_user_id: { ...genericId, nullable: true },
        created_at: dateTimeField,
        signed_url: {
          type: 'string',
          nullable: true,
          description: 'Short-lived (1 hour) download URL generated per response; null when signing fails.'
        }
      }
    },
    QuizQuestion: {
      type: 'object',
      required: ['prompt', 'question_type'],
      properties: {
        question_id: { type: 'string' },
        prompt: { type: 'string' },
        question_type: { type: 'string', enum: ['multiple_choice', 'essay'] },
        options: {
          type: 'array',
          items: { type: 'string' }
        },
        correct_option: { type: 'integer', nullable: true },
        expected_answer: { type: 'string', nullable: true },
        points: { type: 'number', format: 'float', minimum: 0.1 }
      }
    },
    Quiz: {
      type: 'object',
      properties: {
        id: genericId,
        class_subject_id: genericId,
        title: { type: 'string' },
        description: { type: 'string', nullable: true },
        questions: {
          type: 'array',
          items: { $ref: '#/components/schemas/QuizQuestion' }
        },
        available_from: { ...dateTimeField, nullable: true },
        due_date: { ...dateTimeField, nullable: true },
        time_limit_minutes: { type: 'integer', nullable: true },
        attempt_limit: { type: 'integer', minimum: 1, maximum: 20 },
        created_by: { ...genericId, nullable: true },
        created_at: dateTimeField
      }
    },
    QuizAnswer: {
      type: 'object',
      required: ['question_id'],
      properties: {
        question_id: { type: 'string' },
        selected_option: { type: 'integer', nullable: true },
        response_text: { type: 'string', nullable: true }
      }
    },
    QuizAttempt: {
      type: 'object',
      properties: {
        id: genericId,
        quiz_id: genericId,
        student_id: genericId,
        attempt_number: { type: 'integer' },
        answers: {
          type: 'array',
          items: { $ref: '#/components/schemas/QuizAnswer' }
        },
        status: { type: 'string', enum: ['submitted', 'needs_grading', 'graded'] },
        auto_score: { type: 'number', format: 'float' },
        manual_score: { type: 'number', format: 'float' },
        score: { type: 'number', format: 'float' },
        max_score: { type: 'number', format: 'float' },
        feedback: { type: 'string', nullable: true },
        graded_by: { ...genericId, nullable: true },
        graded_at: { ...dateTimeField, nullable: true },
        started_at: dateTimeField,
        submitted_at: dateTimeField
      }
    },
    QuizBankQuestion: {
      type: 'object',
      properties: {
        id: genericId,
        teacher_id: genericId,
        class_subject_id: { ...genericId, nullable: true },
        prompt: { type: 'string' },
        question_type: { type: 'string', enum: ['multiple_choice', 'essay'] },
        options: { type: 'array', items: { type: 'string' } },
        correct_option: { type: 'integer', nullable: true },
        expected_answer: { type: 'string', nullable: true },
        default_points: { type: 'number', format: 'float' },
        created_at: dateTimeField
      }
    },
    TimetableEntry: {
      type: 'object',
      properties: {
        id: genericId,
        class_subject_id: genericId,
        day_of_week: { type: 'integer', minimum: 1, maximum: 7 },
        start_time: { type: 'string', example: '08:30:00' },
        end_time: { type: 'string', example: '09:30:00' },
        room: { type: 'string', nullable: true },
        period_label: { type: 'string', nullable: true },
        created_at: dateTimeField
      }
    },
    CalendarEvent: {
      type: 'object',
      properties: {
        id: genericId,
        title: { type: 'string' },
        description: { type: 'string', nullable: true },
        event_type: { type: 'string', enum: ['class', 'exam', 'meeting', 'holiday', 'deadline', 'activity'] },
        starts_at: dateTimeField,
        ends_at: dateTimeField,
        location: { type: 'string', nullable: true },
        class_id: { ...genericId, nullable: true },
        target_role: { type: 'string', enum: targetRoleEnum, nullable: true },
        created_by: { ...genericId, nullable: true },
        created_at: dateTimeField
      }
    },
    ReportCardEntry: {
      type: 'object',
      properties: {
        id: genericId,
        report_card_id: genericId,
        class_subject_id: genericId,
        coursework_average: { type: 'number', format: 'float', nullable: true },
        quiz_average: { type: 'number', format: 'float', nullable: true },
        overall_score: { type: 'number', format: 'float' },
        letter_grade: { type: 'string', nullable: true },
        remarks: { type: 'string', nullable: true },
        created_at: dateTimeField
      }
    },
    ReportCard: {
      type: 'object',
      properties: {
        id: genericId,
        student_id: genericId,
        class_id: genericId,
        term_label: { type: 'string' },
        academic_year: { type: 'string' },
        status: { type: 'string', enum: ['draft', 'published'] },
        overall_average: { type: 'number', format: 'float' },
        attendance_rate: { type: 'number', format: 'float', nullable: true },
        teacher_comment: { type: 'string', nullable: true },
        admin_comment: { type: 'string', nullable: true },
        generated_by: { ...genericId, nullable: true },
        published_at: { ...dateTimeField, nullable: true },
        created_at: dateTimeField,
        entries: {
          type: 'array',
          items: { $ref: '#/components/schemas/ReportCardEntry' }
        }
      }
    },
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
    Invoice: {
      type: 'object',
      properties: {
        id: genericId,
        user_id: genericId,
        title: { type: 'string' },
        description: { type: 'string', nullable: true },
        amount: { type: 'number', format: 'float' },
        status: { type: 'string', enum: invoiceStatusEnum },
        due_date: dateField,
        created_at: dateTimeField
      }
    },
    Payment: {
      type: 'object',
      properties: {
        id: genericId,
        invoice_id: genericId,
        amount: { type: 'number', format: 'float' },
        payment_method: { type: 'string', enum: paymentMethodEnum },
        payment_date: dateTimeField,
        status: { type: 'string', enum: paymentStatusEnum },
        transaction_id: { type: 'string', nullable: true },
        created_at: dateTimeField
      }
    },
    DirectMessage: {
      type: 'object',
      properties: {
        id: genericId,
        conversation_id: genericId,
        sender_id: genericId,
        receiver_id: { ...genericId, nullable: true },
        message_body: { type: 'string' },
        is_read: { type: 'boolean' },
        created_at: dateTimeField,
        sender: { $ref: '#/components/schemas/User' },
        receiver: { $ref: '#/components/schemas/User' }
      }
    },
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
    Notification: {
      type: 'object',
      properties: {
        id: genericId,
        user_id: genericId,
        title: { type: 'string' },
        message: { type: 'string' },
        type: { type: 'string', enum: ['system', 'message', 'billing', 'academic', 'attendance', 'leave'] },
        is_read: { type: 'boolean' },
        link: { type: 'string', nullable: true },
        created_at: dateTimeField
      }
    },
    AnalyticsPoint: {
      type: 'object',
      properties: {
        label: { type: 'string' },
        value: { type: 'number', format: 'float' },
        group: { type: 'string', nullable: true },
        period: { type: 'string', nullable: true }
      },
      additionalProperties: true
    },
    Asset: {
      type: 'object',
      properties: {
        id: genericId,
        name: { type: 'string' },
        asset_type: { type: 'string', enum: ['laptop', 'book', 'equipment', 'other'] },
        serial_number: { type: 'string', nullable: true },
        description: { type: 'string', nullable: true },
        status: { type: 'string', enum: ['available', 'assigned', 'maintenance', 'lost', 'retired'] },
        purchase_date: { ...dateField, nullable: true },
        created_at: dateTimeField
      }
    },
    AssetAssignment: {
      type: 'object',
      properties: {
        id: genericId,
        asset_id: genericId,
        user_id: genericId,
        assigned_date: dateTimeField,
        due_date: { ...dateTimeField, nullable: true },
        return_date: { ...dateTimeField, nullable: true },
        status: { type: 'string', enum: ['active', 'returned', 'overdue'] },
        condition_on_checkout: { type: 'string', nullable: true },
        condition_on_return: { type: 'string', nullable: true },
        assigned_by: { ...genericId, nullable: true },
        created_at: dateTimeField
      }
    },
    AuthSession: {
      type: 'object',
      properties: {
        token: { type: 'string' },
        user: { $ref: '#/components/schemas/User' }
      }
    },

    LoginRequest: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: { type: 'string', format: 'email' },
        password: { type: 'string', format: 'password', minLength: 6 }
      }
    },
    UserCreateRequest: {
      type: 'object',
      required: ['full_name', 'email', 'password', 'role'],
      properties: {
        full_name: { type: 'string' },
        email: { type: 'string', format: 'email' },
        password: { type: 'string', minLength: 8 },
        role: { type: 'string', enum: roleEnum }
      }
    },
    UserUpdateRequest: {
      type: 'object',
      properties: {
        auth_user_id: genericId,
        full_name: { type: 'string' },
        email: { type: 'string', format: 'email' },
        password: { type: 'string', minLength: 8 },
        role: { type: 'string', enum: roleEnum }
      }
    },
    StudentCreateRequest: {
      type: 'object',
      required: ['user_id', 'student_code'],
      properties: {
        user_id: genericId,
        student_code: { type: 'string' },
        date_of_birth: dateField,
        gender: { type: 'string' },
        phone: { type: 'string' },
        address: { type: 'string' }
      }
    },
    StudentUpdateRequest: {
      type: 'object',
      properties: {
        user_id: genericId,
        student_code: { type: 'string' },
        date_of_birth: dateField,
        gender: { type: 'string' },
        phone: { type: 'string' },
        address: { type: 'string' }
      }
    },
    TeacherCreateRequest: {
      type: 'object',
      required: ['user_id', 'teacher_code'],
      properties: {
        user_id: genericId,
        teacher_code: { type: 'string' },
        specialization: { type: 'string' },
        phone: { type: 'string' }
      }
    },
    TeacherUpdateRequest: {
      type: 'object',
      properties: {
        user_id: genericId,
        teacher_code: { type: 'string' },
        specialization: { type: 'string' },
        phone: { type: 'string' }
      }
    },
    ParentCreateRequest: {
      type: 'object',
      required: ['user_id'],
      properties: {
        user_id: genericId,
        phone: { type: 'string' },
        address: { type: 'string' }
      }
    },
    ClassCreateRequest: {
      type: 'object',
      required: ['class_name', 'academic_year'],
      properties: {
        class_name: { type: 'string' },
        grade_level: { type: 'string' },
        section: { type: 'string' },
        academic_year: { type: 'string' },
        homeroom_teacher_id: genericId
      }
    },
    ClassUpdateRequest: {
      type: 'object',
      properties: {
        class_name: { type: 'string' },
        grade_level: { type: 'string' },
        section: { type: 'string' },
        academic_year: { type: 'string' },
        homeroom_teacher_id: genericId
      }
    },
    SubjectCreateRequest: {
      type: 'object',
      required: ['subject_name', 'subject_code'],
      properties: {
        subject_name: { type: 'string' },
        subject_code: { type: 'string' }
      }
    },
    SubjectUpdateRequest: {
      type: 'object',
      properties: {
        subject_name: { type: 'string' },
        subject_code: { type: 'string' }
      }
    },
    ClassSubjectCreateRequest: {
      type: 'object',
      required: ['class_id', 'subject_id', 'teacher_id'],
      properties: {
        class_id: genericId,
        subject_id: genericId,
        teacher_id: genericId
      }
    },
    ClassSubjectUpdateRequest: {
      type: 'object',
      properties: {
        class_id: genericId,
        subject_id: genericId,
        teacher_id: genericId
      }
    },
    EnrollmentCreateRequest: {
      type: 'object',
      required: ['student_id', 'class_id'],
      properties: {
        student_id: genericId,
        class_id: genericId
      }
    },
    AttendanceCreateRequest: {
      type: 'object',
      required: ['student_id', 'class_id', 'date', 'status'],
      properties: {
        student_id: genericId,
        class_id: genericId,
        date: dateField,
        status: { type: 'string', enum: statusAttendanceEnum },
        marked_by: genericId
      }
    },
    AttendanceUpdateRequest: {
      type: 'object',
      properties: {
        student_id: genericId,
        class_id: genericId,
        date: dateField,
        status: { type: 'string', enum: statusAttendanceEnum },
        marked_by: genericId
      }
    },
    AssignmentCreateRequest: {
      type: 'object',
      required: ['class_subject_id', 'title'],
      properties: {
        class_subject_id: genericId,
        title: { type: 'string' },
        description: { type: 'string' },
        due_date: dateTimeField,
        created_by: genericId
      }
    },
    AssignmentUpdateRequest: {
      type: 'object',
      properties: {
        class_subject_id: genericId,
        title: { type: 'string' },
        description: { type: 'string' },
        due_date: dateTimeField,
        created_by: genericId
      }
    },
    GradeCreateRequest: {
      type: 'object',
      required: ['assignment_id', 'student_id', 'score'],
      properties: {
        assignment_id: genericId,
        student_id: genericId,
        score: { type: 'number', minimum: 0, maximum: 100 },
        feedback: { type: 'string' },
        graded_by: genericId
      }
    },
    GradeUpdateRequest: {
      type: 'object',
      properties: {
        assignment_id: genericId,
        student_id: genericId,
        score: { type: 'number', minimum: 0, maximum: 100 },
        feedback: { type: 'string' },
        graded_by: genericId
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
    },
    MaterialCreateRequest: {
      type: 'object',
      required: ['class_subject_id', 'title'],
      properties: {
        class_subject_id: genericId,
        title: { type: 'string' },
        description: { type: 'string' },
        resource_url: { type: 'string' },
        created_by: genericId
      }
    },
    MaterialCreateMultipartRequest: {
      allOf: [
        { $ref: '#/components/schemas/MaterialCreateRequest' },
        {
          type: 'object',
          properties: {
            files: {
              type: 'array',
              description:
                'Up to 5 binary file parts, all under the repeated field name `files` (e.g. `curl -F "files=@chapter-1.pdf"`). Filenames sent as text are ignored and the material is created with no attachments.',
              items: { type: 'string', format: 'binary' }
            }
          }
        }
      ]
    },
    SubmissionCreateRequest: {
      type: 'object',
      required: ['assignment_id'],
      properties: {
        assignment_id: genericId,
        submission_text: { type: 'string' },
        submission_url: { type: 'string' }
      }
    },
    SubmissionCreateMultipartRequest: {
      allOf: [
        { $ref: '#/components/schemas/SubmissionCreateRequest' },
        {
          type: 'object',
          properties: {
            files: {
              type: 'array',
              description:
                'Up to 5 binary file parts, all under the repeated field name `files` (e.g. `curl -F "files=@chapter-summary.pdf"`). Filenames sent as text are ignored and the submission is created with no attachments.',
              items: { type: 'string', format: 'binary' }
            }
          }
        }
      ]
    },
    QuizCreateRequest: {
      type: 'object',
      required: ['class_subject_id', 'title', 'questions'],
      properties: {
        class_subject_id: genericId,
        title: { type: 'string' },
        description: { type: 'string' },
        available_from: dateTimeField,
        due_date: dateTimeField,
        time_limit_minutes: { type: 'integer', minimum: 1, maximum: 600 },
        attempt_limit: { type: 'integer', minimum: 1, maximum: 20 },
        questions: {
          type: 'array',
          minItems: 1,
          items: { $ref: '#/components/schemas/QuizQuestion' }
        }
      }
    },
    QuizSubmitAttemptRequest: {
      type: 'object',
      required: ['answers'],
      properties: {
        answers: {
          type: 'array',
          items: { $ref: '#/components/schemas/QuizAnswer' }
        }
      }
    },
    QuizBankQuestionCreateRequest: {
      type: 'object',
      required: ['prompt', 'question_type'],
      properties: {
        class_subject_id: genericId,
        prompt: { type: 'string' },
        question_type: { type: 'string', enum: ['multiple_choice', 'essay'] },
        options: { type: 'array', items: { type: 'string' } },
        correct_option: { type: 'integer' },
        expected_answer: { type: 'string' },
        default_points: { type: 'number', minimum: 0.1, maximum: 100 }
      }
    },
    QuizAttemptReviewRequest: {
      type: 'object',
      required: ['reviews'],
      properties: {
        reviews: {
          type: 'array',
          items: {
            type: 'object',
            required: ['question_id', 'manual_score'],
            properties: {
              question_id: { type: 'string' },
              manual_score: { type: 'number', minimum: 0, maximum: 100 },
              review_comment: { type: 'string' }
            }
          }
        },
        feedback: { type: 'string' }
      }
    },
    TimetableEntryCreateRequest: {
      type: 'object',
      required: ['class_subject_id', 'day_of_week', 'start_time', 'end_time'],
      properties: {
        class_subject_id: genericId,
        day_of_week: { type: 'integer', minimum: 1, maximum: 7 },
        start_time: { type: 'string', example: '08:30:00' },
        end_time: { type: 'string', example: '09:30:00' },
        room: { type: 'string' },
        period_label: { type: 'string' }
      }
    },
    TimetableEntryUpdateRequest: {
      type: 'object',
      properties: {
        class_subject_id: genericId,
        day_of_week: { type: 'integer', minimum: 1, maximum: 7 },
        start_time: { type: 'string' },
        end_time: { type: 'string' },
        room: { type: 'string' },
        period_label: { type: 'string' }
      }
    },
    CalendarEventCreateRequest: {
      type: 'object',
      required: ['title', 'event_type', 'starts_at', 'ends_at'],
      properties: {
        title: { type: 'string' },
        description: { type: 'string' },
        event_type: { type: 'string', enum: ['class', 'exam', 'meeting', 'holiday', 'deadline', 'activity'] },
        starts_at: dateTimeField,
        ends_at: dateTimeField,
        location: { type: 'string' },
        class_id: genericId,
        target_role: { type: 'string', enum: targetRoleEnum }
      }
    },
    CalendarEventUpdateRequest: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        description: { type: 'string' },
        event_type: { type: 'string', enum: ['class', 'exam', 'meeting', 'holiday', 'deadline', 'activity'] },
        starts_at: dateTimeField,
        ends_at: dateTimeField,
        location: { type: 'string' },
        class_id: genericId,
        target_role: { type: 'string', enum: targetRoleEnum }
      }
    },
    ReportCardGenerateRequest: {
      type: 'object',
      required: ['student_id', 'class_id', 'term_label', 'academic_year'],
      properties: {
        student_id: genericId,
        class_id: genericId,
        term_label: { type: 'string' },
        academic_year: { type: 'string' },
        teacher_comment: { type: 'string' },
        admin_comment: { type: 'string' }
      }
    },
    ReportCardPublishRequest: {
      type: 'object',
      properties: {
        admin_comment: { type: 'string' }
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
    },
    InvoiceCreateRequest: {
      type: 'object',
      required: ['user_id', 'title', 'amount', 'due_date'],
      properties: {
        user_id: genericId,
        title: { type: 'string' },
        description: { type: 'string' },
        amount: { type: 'number', minimum: 0.01 },
        status: { type: 'string', enum: invoiceStatusEnum },
        due_date: dateField
      }
    },
    InvoiceUpdateRequest: {
      type: 'object',
      properties: {
        user_id: genericId,
        title: { type: 'string' },
        description: { type: 'string' },
        amount: { type: 'number', minimum: 0.01 },
        status: { type: 'string', enum: invoiceStatusEnum },
        due_date: dateField
      }
    },
    PaymentCreateRequest: {
      type: 'object',
      required: ['invoice_id', 'amount', 'payment_method'],
      description:
        'The invoice must belong to the caller (a parent covers their linked children), and amount must not exceed the invoice total. Settling an invoice updates its status to paid.',
      properties: {
        invoice_id: genericId,
        amount: { type: 'number', minimum: 0.01 },
        payment_method: { type: 'string', enum: paymentMethodEnum },
        payment_date: dateTimeField,
        status: {
          type: 'string',
          enum: paymentStatusEnum,
          description:
            'Admin only. A payment submitted by any other role is always recorded as pending; an admin (or a payment gateway) settles it.'
        },
        transaction_id: { type: 'string' }
      }
    },
    PaymentUpdateRequest: {
      type: 'object',
      properties: {
        invoice_id: genericId,
        amount: { type: 'number', minimum: 0.01 },
        payment_method: { type: 'string', enum: paymentMethodEnum },
        payment_date: dateTimeField,
        status: { type: 'string', enum: paymentStatusEnum },
        transaction_id: { type: 'string' }
      }
    },
    DirectMessageCreateRequest: {
      type: 'object',
      required: ['receiver_id', 'message_body'],
      properties: {
        receiver_id: genericId,
        message_body: { type: 'string' }
      }
    },
    DirectMessageUpdateRequest: {
      type: 'object',
      description: 'Read state is the only mutable field; message body and attribution are immutable once delivered.',
      properties: {
        is_read: { type: 'boolean' }
      },
      additionalProperties: false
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
    },
    NotificationCreateRequest: {
      type: 'object',
      required: ['user_id', 'title', 'message', 'type'],
      properties: {
        user_id: genericId,
        title: { type: 'string' },
        message: { type: 'string' },
        type: { type: 'string', enum: ['system', 'message', 'billing', 'academic', 'attendance', 'leave'] },
        is_read: { type: 'boolean' },
        link: { type: 'string' }
      }
    },
    NotificationUpdateRequest: {
      type: 'object',
      description:
        'Recipients may only flip is_read; the other fields are accepted from an admin. A recipient may only address their own notifications.',
      properties: {
        title: { type: 'string' },
        message: { type: 'string' },
        type: { type: 'string', enum: ['system', 'message', 'billing', 'academic', 'attendance', 'leave'] },
        is_read: { type: 'boolean' },
        link: { type: 'string' }
      }
    },
    AssetCreateRequest: {
      type: 'object',
      required: ['name', 'asset_type'],
      properties: {
        name: { type: 'string' },
        asset_type: { type: 'string', enum: ['laptop', 'book', 'equipment', 'other'] },
        serial_number: { type: 'string' },
        description: { type: 'string' },
        status: { type: 'string', enum: ['available', 'assigned', 'maintenance', 'lost', 'retired'] },
        purchase_date: dateField
      }
    },
    AssetUpdateRequest: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        asset_type: { type: 'string', enum: ['laptop', 'book', 'equipment', 'other'] },
        serial_number: { type: 'string' },
        description: { type: 'string' },
        status: { type: 'string', enum: ['available', 'assigned', 'maintenance', 'lost', 'retired'] },
        purchase_date: dateField
      }
    },
    AssetAssignRequest: {
      type: 'object',
      required: ['user_id'],
      properties: {
        user_id: genericId,
        assignment_date: dateTimeField,
        return_date: dateTimeField
      }
    }
  };
}

export function generateOpenApiSpec(app) {
  const endpoints = listEndpoints(app);
  const paths = {};
  const tagSet = new Set();

  for (const endpoint of endpoints) {
    if (!endpoint.path.startsWith('/api')) {
      continue;
    }
    if (endpoint.path.startsWith('/api/docs')) {
      continue;
    }

    const openApiPath = toOpenApiPath(endpoint.path);
    const tag = getTagFromPath(openApiPath);
    tagSet.add(tag);

    if (!paths[openApiPath]) {
      paths[openApiPath] = {};
    }

    for (const method of endpoint.methods) {
      const normalizedMethod = method.toLowerCase();
      if (normalizedMethod === 'head' || normalizedMethod === 'options') {
        continue;
      }

      paths[openApiPath][normalizedMethod] = buildOperation(normalizedMethod, openApiPath, tag);
    }
  }

  return {
    openapi: '3.0.3',
    info: {
      title: 'School Management System API',
      version: '1.0.0',
      description: DEV_DOC_DESCRIPTION,
      contact: {
        name: 'School Management Backend Team'
      }
    },
    // Relative first: it resolves to whichever host is serving these docs, so
    // "Try it out" works on staging/production and over LAN. The absolute
    // localhost entry stays available for tooling that needs a full URL.
    servers: [
      {
        url: '/',
        description: 'Current host'
      },
      {
        url: 'http://localhost:5000',
        description: 'Local development server (only when the API runs on this machine at port 5000)'
      }
    ],
    tags: [...tagSet]
      .sort((a, b) => a.localeCompare(b))
      .map((tagName) => ({
        name: toTitleCase(tagName),
        description: TAG_DESCRIPTIONS[toTitleCase(tagName)]
      })),
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: buildSchemas()
    },
    paths
  };
}
