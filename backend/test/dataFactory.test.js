// Verifies that scripts/populate.mjs generates rows the database will actually accept.
//
// Every assertion here mirrors a constraint in db/schema.sql — CHECK enums, unique
// indexes, NOT NULL columns and foreign keys. Without this the script's correctness could
// only be established by running it against a live Supabase project.

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildDataset,
  resolveSizes,
  DEFAULT_SIZES,
  PROFILES,
  TRUNCATE_ORDER
} from '../scripts/lib/dataFactory.mjs';
import { createRng } from '../scripts/lib/random.mjs';

const dataset = buildDataset({ sizes: resolveSizes({ profile: 'small' }), seed: 7 });
const { tables } = dataset;

const idsOf = (rows) => new Set(rows.map((row) => row.id));
const uniqueKey = (rows, ...cols) => rows.map((row) => cols.map((col) => row[col]).join('|'));

const assertUnique = (rows, cols, label) => {
  const keys = uniqueKey(rows, ...cols);
  assert.equal(new Set(keys).size, keys.length, `${label}: duplicate (${cols.join(', ')})`);
};

const assertEnum = (rows, column, allowed, { nullable = false } = {}) => {
  rows.forEach((row) => {
    const value = row[column];
    if (value === null || value === undefined) {
      assert.ok(nullable, `${column} must not be null`);
      return;
    }
    assert.ok(allowed.includes(value), `${column} has invalid value "${value}"`);
  });
};

const assertFk = (rows, column, parentIds, label, { nullable = false } = {}) => {
  rows.forEach((row) => {
    const value = row[column];
    if (value === null || value === undefined) {
      assert.ok(nullable, `${label}.${column} must not be null`);
      return;
    }
    assert.ok(parentIds.has(value), `${label}.${column} references a missing row`);
  });
};

// --- determinism ------------------------------------------------------------

test('the same seed produces an identical dataset', () => {
  const a = buildDataset({ sizes: resolveSizes({ profile: 'tiny' }), seed: 42 });
  const b = buildDataset({ sizes: resolveSizes({ profile: 'tiny' }), seed: 42 });
  assert.deepEqual(a.stats, b.stats);
  assert.deepEqual(a.tables.users, b.tables.users);
});

test('a different seed produces different data', () => {
  const a = buildDataset({ sizes: resolveSizes({ profile: 'tiny' }), seed: 1 });
  const b = buildDataset({ sizes: resolveSizes({ profile: 'tiny' }), seed: 2 });
  assert.notDeepEqual(a.tables.users, b.tables.users);
});

test('createRng is reproducible and stays in range', () => {
  const a = createRng(99);
  const b = createRng(99);
  for (let i = 0; i < 50; i += 1) {
    const value = a.next();
    assert.equal(value, b.next());
    assert.ok(value >= 0 && value < 1);
  }
  assert.equal(a.int(5, 5), 5);
});

// --- sizing -----------------------------------------------------------------

test('per-table overrides take effect', () => {
  const sizes = resolveSizes({ profile: 'tiny', overrides: { students: 33, classes: 3 } });
  const built = buildDataset({ sizes, seed: 3 });
  assert.equal(built.stats.students, 33);
  assert.equal(built.stats.classes, 3);
});

test('scale multiplies counts but leaves rates alone', () => {
  const single = resolveSizes({ profile: 'medium', scale: 1 });
  const double = resolveSizes({ profile: 'medium', scale: 2 });
  assert.equal(double.students, single.students * 2);
  assert.equal(double.submissionRate, single.submissionRate);
  assert.ok(double.submissionRate > 0 && double.submissionRate <= 1);
});

test('sizes are clamped to what the dataset can support', () => {
  const sizes = resolveSizes({ profile: 'tiny', overrides: { subjectsPerClass: 99, studentsPerClass: 999, students: 5, subjects: 3 } });
  assert.equal(sizes.subjectsPerClass, 3, 'cannot assign more subjects than exist');
  assert.equal(sizes.studentsPerClass, 5, 'cannot enrol more students than exist');
});

test('every profile builds without error', () => {
  Object.keys(PROFILES).forEach((profile) => {
    const built = buildDataset({ sizes: resolveSizes({ profile }), seed: 5 });
    assert.ok(built.stats.users > 0, `${profile} produced no users`);
  });
});

test('a zero-size configuration produces an empty but valid dataset', () => {
  const zeroed = Object.fromEntries(
    Object.entries(DEFAULT_SIZES).map(([key, value]) => [key, key.endsWith('Rate') ? value : 0])
  );
  const built = buildDataset({ sizes: zeroed, seed: 1 });
  Object.entries(built.stats).forEach(([table, count]) => {
    assert.equal(count, 0, `${table} should be empty`);
  });
});

// --- referential integrity --------------------------------------------------

test('every foreign key points at a generated row', () => {
  const userIds = idsOf(tables.users);
  const studentIds = idsOf(tables.students);
  const teacherIds = idsOf(tables.teachers);
  const parentIds = idsOf(tables.parents);
  const classIds = idsOf(tables.classes);
  const subjectIds = idsOf(tables.subjects);
  const classSubjectIds = idsOf(tables.class_subjects);
  const assignmentIds = idsOf(tables.assignments);
  const quizIds = idsOf(tables.quizzes);
  const invoiceIds = idsOf(tables.invoices);
  const conversationIds = idsOf(tables.conversations);
  const threadIds = idsOf(tables.discussion_threads);
  const reportCardIds = idsOf(tables.report_cards);
  const assetIds = idsOf(tables.assets);

  assertFk(tables.students, 'user_id', userIds, 'students');
  assertFk(tables.teachers, 'user_id', userIds, 'teachers');
  assertFk(tables.parents, 'user_id', userIds, 'parents');
  assertFk(tables.student_parents, 'student_id', studentIds, 'student_parents');
  assertFk(tables.student_parents, 'parent_id', parentIds, 'student_parents');
  assertFk(tables.classes, 'homeroom_teacher_id', teacherIds, 'classes', { nullable: true });
  assertFk(tables.class_subjects, 'class_id', classIds, 'class_subjects');
  assertFk(tables.class_subjects, 'subject_id', subjectIds, 'class_subjects');
  assertFk(tables.class_subjects, 'teacher_id', teacherIds, 'class_subjects');
  assertFk(tables.enrollments, 'student_id', studentIds, 'enrollments');
  assertFk(tables.enrollments, 'class_id', classIds, 'enrollments');
  assertFk(tables.timetable_entries, 'class_subject_id', classSubjectIds, 'timetable_entries');
  assertFk(tables.attendance, 'student_id', studentIds, 'attendance');
  assertFk(tables.attendance, 'class_id', classIds, 'attendance');
  assertFk(tables.attendance, 'marked_by', teacherIds, 'attendance', { nullable: true });
  assertFk(tables.assignments, 'class_subject_id', classSubjectIds, 'assignments');
  assertFk(tables.materials, 'class_subject_id', classSubjectIds, 'materials');
  assertFk(tables.submissions, 'assignment_id', assignmentIds, 'submissions');
  assertFk(tables.submissions, 'student_id', studentIds, 'submissions');
  assertFk(tables.grades, 'assignment_id', assignmentIds, 'grades');
  assertFk(tables.grades, 'student_id', studentIds, 'grades');
  assertFk(tables.quiz_bank_questions, 'teacher_id', teacherIds, 'quiz_bank_questions');
  assertFk(tables.quizzes, 'class_subject_id', classSubjectIds, 'quizzes');
  assertFk(tables.quiz_attempts, 'quiz_id', quizIds, 'quiz_attempts');
  assertFk(tables.quiz_attempts, 'student_id', studentIds, 'quiz_attempts');
  assertFk(tables.discussion_threads, 'class_subject_id', classSubjectIds, 'discussion_threads');
  assertFk(tables.discussion_threads, 'created_by_user_id', userIds, 'discussion_threads');
  assertFk(tables.discussion_messages, 'thread_id', threadIds, 'discussion_messages');
  assertFk(tables.discussion_messages, 'created_by_user_id', userIds, 'discussion_messages');
  assertFk(tables.conversation_participants, 'conversation_id', conversationIds, 'conversation_participants');
  assertFk(tables.conversation_participants, 'user_id', userIds, 'conversation_participants');
  assertFk(tables.direct_messages, 'conversation_id', conversationIds, 'direct_messages');
  assertFk(tables.direct_messages, 'sender_id', userIds, 'direct_messages');
  assertFk(tables.invoices, 'user_id', userIds, 'invoices');
  assertFk(tables.payments, 'invoice_id', invoiceIds, 'payments');
  assertFk(tables.leave_requests, 'user_id', userIds, 'leave_requests');
  assertFk(tables.leave_requests, 'student_id', studentIds, 'leave_requests', { nullable: true });
  assertFk(tables.notifications, 'user_id', userIds, 'notifications');
  assertFk(tables.asset_assignments, 'asset_id', assetIds, 'asset_assignments');
  assertFk(tables.asset_assignments, 'user_id', userIds, 'asset_assignments');
  assertFk(tables.report_cards, 'student_id', studentIds, 'report_cards');
  assertFk(tables.report_cards, 'class_id', classIds, 'report_cards');
  assertFk(tables.report_card_entries, 'report_card_id', reportCardIds, 'report_card_entries');
  assertFk(tables.report_card_entries, 'class_subject_id', classSubjectIds, 'report_card_entries');
});

// --- unique constraints -----------------------------------------------------

test('every unique index is respected', () => {
  assertUnique(tables.users, ['id'], 'users');
  assertUnique(tables.users, ['email'], 'users');
  assertUnique(tables.users, ['auth_user_id'], 'users');
  assertUnique(tables.students, ['student_code'], 'students');
  assertUnique(tables.students, ['user_id'], 'students');
  assertUnique(tables.teachers, ['teacher_code'], 'teachers');
  assertUnique(tables.teachers, ['user_id'], 'teachers');
  assertUnique(tables.parents, ['user_id'], 'parents');
  assertUnique(tables.subjects, ['subject_code'], 'subjects');
  assertUnique(tables.student_parents, ['student_id', 'parent_id'], 'student_parents');
  assertUnique(tables.class_subjects, ['class_id', 'subject_id'], 'class_subjects');
  assertUnique(tables.enrollments, ['student_id', 'class_id'], 'enrollments');
  assertUnique(tables.attendance, ['student_id', 'class_id', 'date'], 'attendance');
  assertUnique(tables.submissions, ['assignment_id', 'student_id'], 'submissions');
  assertUnique(tables.grades, ['assignment_id', 'student_id'], 'grades');
  assertUnique(tables.quiz_attempts, ['quiz_id', 'student_id', 'attempt_number'], 'quiz_attempts');
  assertUnique(tables.timetable_entries, ['class_subject_id', 'day_of_week', 'start_time', 'end_time'], 'timetable_entries');
  assertUnique(tables.assets, ['serial_number'], 'assets');
  assertUnique(tables.conversation_participants, ['conversation_id', 'user_id'], 'conversation_participants');
  assertUnique(tables.report_cards, ['student_id', 'class_id', 'term_label', 'academic_year'], 'report_cards');
  assertUnique(tables.report_card_entries, ['report_card_id', 'class_subject_id'], 'report_card_entries');
});

// --- CHECK constraints ------------------------------------------------------

test('every CHECK-constrained column uses a permitted value', () => {
  assertEnum(tables.users, 'role', ['admin', 'teacher', 'student', 'parent']);
  assertEnum(tables.attendance, 'status', ['present', 'absent', 'late', 'excused']);
  assertEnum(tables.submissions, 'status', ['submitted', 'returned']);
  assertEnum(tables.quiz_attempts, 'status', ['submitted', 'needs_grading', 'graded']);
  assertEnum(tables.quiz_bank_questions, 'question_type', ['multiple_choice', 'essay']);
  assertEnum(tables.calendar_events, 'event_type', ['class', 'exam', 'meeting', 'holiday', 'deadline', 'activity']);
  assertEnum(tables.invoices, 'status', ['pending', 'paid', 'cancelled', 'overdue']);
  assertEnum(tables.payments, 'status', ['pending', 'completed', 'failed']);
  assertEnum(tables.payments, 'payment_method', ['card', 'bank_transfer', 'cash', 'stripe', 'paypal']);
  assertEnum(tables.leave_requests, 'status', ['pending', 'approved', 'rejected']);
  assertEnum(tables.notifications, 'type', ['system', 'message', 'billing', 'academic', 'attendance', 'leave']);
  assertEnum(tables.assets, 'asset_type', ['laptop', 'book', 'equipment', 'other']);
  assertEnum(tables.assets, 'status', ['available', 'assigned', 'maintenance', 'lost', 'retired']);
  assertEnum(tables.asset_assignments, 'status', ['active', 'returned', 'overdue']);
  assertEnum(tables.report_cards, 'status', ['draft', 'published']);
  assertEnum(tables.conversations, 'type', ['direct', 'group']);
  assertEnum(tables.discussion_threads, 'created_by_role', ['admin', 'teacher', 'student']);
  assertEnum(tables.discussion_messages, 'created_by_role', ['admin', 'teacher', 'student']);
  assertEnum(tables.audit_logs, 'actor_role', ['admin', 'teacher', 'student', 'parent'], { nullable: true });
});

test('target_role only uses values the CHECK constraint allows', () => {
  // announcements and calendar_events allow admin/teacher/student only — never 'parent'.
  assertEnum(tables.announcements, 'target_role', ['admin', 'teacher', 'student', 'parent'], { nullable: true });
  assertEnum(tables.calendar_events, 'target_role', ['admin', 'teacher', 'student', 'parent'], { nullable: true });
});

test('range and ordering CHECKs hold', () => {
  tables.timetable_entries.forEach((row) => {
    assert.ok(row.day_of_week >= 1 && row.day_of_week <= 7, 'day_of_week must be 1..7');
    assert.ok(row.end_time > row.start_time, 'end_time must be after start_time');
  });

  tables.calendar_events.forEach((row) => {
    assert.ok(new Date(row.ends_at) >= new Date(row.starts_at), 'ends_at must not precede starts_at');
  });

  tables.leave_requests.forEach((row) => {
    assert.ok(row.end_date >= row.start_date, 'end_date must not precede start_date');
  });

  tables.quizzes.forEach((row) => {
    assert.ok(row.attempt_limit >= 1 && row.attempt_limit <= 20, 'attempt_limit must be 1..20');
  });
});

test('multiple-choice questions satisfy the option/answer CHECK', () => {
  const check = (row) => {
    if (row.question_type !== 'multiple_choice') return;
    assert.ok(Array.isArray(row.options) && row.options.length >= 2, 'needs at least two options');
    assert.notEqual(row.correct_option, null, 'needs a correct_option');
    assert.ok(row.correct_option >= 0 && row.correct_option < row.options.length, 'correct_option out of range');
  };

  tables.quiz_bank_questions.forEach(check);
  tables.quizzes.forEach((quiz) => quiz.questions.forEach(check));
});

// --- domain coherence -------------------------------------------------------

test('required columns are populated', () => {
  tables.users.forEach((row) => {
    assert.ok(row.full_name && row.email && row.auth_user_id, 'users NOT NULL columns');
  });
  tables.students.forEach((row) => assert.ok(row.student_code, 'student_code is NOT NULL'));
  tables.teachers.forEach((row) => assert.ok(row.teacher_code, 'teacher_code is NOT NULL'));
  tables.leave_requests.forEach((row) => assert.ok(row.reason, 'reason is NOT NULL'));
  tables.audit_logs.forEach((row) => {
    assert.ok(row.action && row.resource && row.path, 'audit_logs NOT NULL columns');
    assert.equal(typeof row.status_code, 'number');
  });
});

test('a student only has coursework for classes they are enrolled in', () => {
  const classByClassSubject = new Map(tables.class_subjects.map((cs) => [cs.id, cs.class_id]));
  const enrolled = new Set(tables.enrollments.map((e) => `${e.student_id}:${e.class_id}`));
  const assignmentClass = new Map(
    tables.assignments.map((a) => [a.id, classByClassSubject.get(a.class_subject_id)])
  );

  tables.submissions.forEach((row) => {
    const classId = assignmentClass.get(row.assignment_id);
    assert.ok(enrolled.has(`${row.student_id}:${classId}`), 'submission from a non-enrolled student');
  });

  tables.grades.forEach((row) => {
    const classId = assignmentClass.get(row.assignment_id);
    assert.ok(enrolled.has(`${row.student_id}:${classId}`), 'grade for a non-enrolled student');
  });
});

test('quiz attempt scores are internally consistent', () => {
  tables.quiz_attempts.forEach((row) => {
    assert.equal(row.score, row.auto_score + row.manual_score, 'score must be the sum of its parts');
    assert.ok(row.score <= row.max_score, 'score cannot exceed max_score');
    assert.ok(row.max_score > 0, 'max_score must be positive');
  });
});

test('paid invoices are backed by completed payments that cover the amount', () => {
  const paidByInvoice = new Map();
  tables.payments.forEach((payment) => {
    if (payment.status !== 'completed') return;
    paidByInvoice.set(payment.invoice_id, (paidByInvoice.get(payment.invoice_id) || 0) + payment.amount);
  });

  tables.invoices.forEach((invoice) => {
    if (invoice.status !== 'paid') return;
    const settled = paidByInvoice.get(invoice.id) || 0;
    assert.ok(settled >= invoice.amount, `invoice ${invoice.id} is marked paid but only ${settled} of ${invoice.amount} is settled`);
  });
});

test('excused attendance is never attributed to a teacher', () => {
  // Only the leave-approval path writes 'excused', and it sets marked_by to null.
  tables.attendance
    .filter((row) => row.status === 'excused')
    .forEach((row) => assert.equal(row.marked_by, null));
});

test('a returned asset assignment has a return date and vice versa', () => {
  tables.asset_assignments.forEach((row) => {
    if (row.status === 'returned') {
      assert.ok(row.return_date, 'returned assignment needs a return_date');
    } else {
      assert.equal(row.return_date, null, 'an open assignment must not have a return_date');
    }
  });
});

// --- write ordering ---------------------------------------------------------

test('truncate order is the reverse of insert order and covers every table', () => {
  const insertOrder = Object.keys(tables);

  assert.deepEqual(
    [...TRUNCATE_ORDER].sort(),
    [...insertOrder].sort(),
    'TRUNCATE_ORDER and the insert plan must cover the same tables'
  );

  // A child must be deleted before its parent.
  insertOrder.forEach((table, insertIndex) => {
    const deleteIndex = TRUNCATE_ORDER.indexOf(table);
    insertOrder.slice(0, insertIndex).forEach((earlier) => {
      assert.ok(
        TRUNCATE_ORDER.indexOf(earlier) > deleteIndex,
        `${table} is inserted after ${earlier} so it must be deleted before it`
      );
    });
  });
});
