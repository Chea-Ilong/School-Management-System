// Pure row generation for scripts/populate.mjs.
//
// Nothing here touches the network or the database: given a size config and a seed it
// returns the complete set of rows to insert, in dependency order. That keeps the
// generation logic testable (see test/dataFactory.test.js), which matters because every
// row has to satisfy the CHECK constraints and unique indexes in db/schema.sql.

import { createRng, createUuidFactory, toDateOnly, addDays, recentSchoolDays } from './random.mjs';

// --- vocabulary -------------------------------------------------------------

const FIRST_NAMES = [
  'Amelia', 'Noah', 'Olivia', 'Liam', 'Ava', 'Ethan', 'Sophia', 'Mason', 'Isabella', 'Lucas',
  'Mia', 'Elijah', 'Charlotte', 'James', 'Amara', 'Benjamin', 'Harper', 'Daniel', 'Layla', 'Henry',
  'Zara', 'Samuel', 'Nora', 'Idris', 'Chloe', 'Omar', 'Ruby', 'Malik', 'Priya', 'Tomas',
  'Ines', 'Kai', 'Leila', 'Arjun', 'Freya', 'Yusuf', 'Maya', 'Andre', 'Sana', 'Felix'
];

const LAST_NAMES = [
  'Carter', 'Nguyen', 'Okafor', 'Silva', 'Haddad', 'Novak', 'Reyes', 'Kimura', 'Bauer', 'Ali',
  'Fischer', 'Costa', 'Mensah', 'Petrov', 'Larsen', 'Rahman', 'Moreau', 'Kowalski', 'Diallo', 'Bianchi',
  'Sharma', 'Oconnor', 'Yilmaz', 'Andersson', 'Duarte', 'Kaur', 'Weber', 'Marino', 'Sosa', 'Feld'
];

const SUBJECT_CATALOGUE = [
  ['Mathematics', 'MATH'], ['English Language', 'ENG'], ['Combined Science', 'SCI'],
  ['History', 'HIST'], ['Geography', 'GEO'], ['Computer Science', 'CS'],
  ['Art and Design', 'ART'], ['Music', 'MUS'], ['Physical Education', 'PE'],
  ['Biology', 'BIO'], ['Chemistry', 'CHEM'], ['Physics', 'PHYS'],
  ['Economics', 'ECON'], ['Literature', 'LIT'], ['Spanish', 'SPA'], ['French', 'FRE']
];

const SPECIALIZATIONS = [
  'Mathematics', 'Sciences', 'Humanities', 'Languages', 'Creative Arts', 'Physical Education',
  'Computing', 'Special Educational Needs'
];

const ASSIGNMENT_TOPICS = [
  'Chapter Review', 'Problem Set', 'Practical Write-up', 'Research Summary', 'Essay',
  'Group Presentation', 'Case Study', 'Field Notes', 'Revision Worksheet', 'Portfolio Entry'
];

const MATERIAL_TOPICS = [
  'Lecture Notes', 'Reading Pack', 'Worked Examples', 'Revision Guide', 'Slide Deck',
  'Reference Sheet', 'Practice Questions', 'Glossary'
];

const ROOMS = ['A101', 'A102', 'B201', 'B202', 'C301', 'C302', 'Lab 1', 'Lab 2', 'Studio', 'Gym'];

const EVENT_TITLES = [
  ['End of Term Exams', 'exam'], ['Parents Evening', 'meeting'], ['Mid-term Break', 'holiday'],
  ['Coursework Deadline', 'deadline'], ['Sports Day', 'activity'], ['Staff Briefing', 'meeting'],
  ['Science Fair', 'activity'], ['Founders Day', 'holiday'], ['Mock Assessments', 'exam']
];

const ANNOUNCEMENT_TITLES = [
  'Timetable update', 'Library opening hours', 'Exam entry deadline', 'Uniform reminder',
  'Bus route change', 'Club sign-ups open', 'Safeguarding update', 'Fee payment reminder'
];

const LEAVE_REASONS = [
  'Medical appointment', 'Family bereavement', 'Illness', 'Religious observance',
  'Approved family travel', 'Hospital admission', 'Sports representation'
];

const ASSET_NAMES = [
  ['Chromebook 14', 'laptop'], ['ThinkPad L14', 'laptop'], ['Science Textbook', 'book'],
  ['Graphing Calculator', 'equipment'], ['Microscope', 'equipment'], ['Projector', 'equipment'],
  ['Atlas', 'book'], ['Tablet 10"', 'laptop'], ['Lab Coat', 'other']
];

const MESSAGE_BODIES = [
  'Could we arrange a short call this week?',
  'Thank you for the update, that is noted.',
  'Please remind them to bring the permission slip.',
  'The homework has been submitted late, is that acceptable?',
  'I have shared the revision pack with the class.',
  'They have been making good progress this term.',
  'Could you confirm the deadline for the coursework?',
  'Noted, I will follow up after the meeting.'
];

const DISCUSSION_TITLES = [
  'Question about the homework', 'Clarification on the reading', 'Exam format',
  'Group project teams', 'Extra practice material', 'Deadline extension request'
];

// --- size configuration -----------------------------------------------------

/**
 * Every key here is individually overridable from the CLI (--key=value) or the
 * environment (POPULATE_KEY=value). Counts are absolute; *Rate keys are probabilities
 * in the 0..1 range; *Per* keys multiply out against their parent.
 */
export const DEFAULT_SIZES = {
  admins: 2,
  teachers: 12,
  students: 120,
  parents: 80,

  subjects: 10,
  classes: 8,
  subjectsPerClass: 5,
  studentsPerClass: 18,
  parentLinksPerStudent: 1,

  timetableEntriesPerClassSubject: 2,
  attendanceDays: 20,
  assignmentsPerClassSubject: 3,
  materialsPerClassSubject: 2,
  quizzesPerClassSubject: 1,
  questionsPerQuiz: 5,
  quizBankQuestionsPerTeacher: 6,

  submissionRate: 0.75,
  gradeRate: 0.8,
  quizAttemptRate: 0.6,
  attendancePresentRate: 0.88,

  announcements: 15,
  calendarEvents: 20,
  discussionThreadsPerClassSubject: 1,
  messagesPerDiscussionThread: 4,

  conversations: 30,
  messagesPerConversation: 6,

  invoicesPerStudent: 2,
  paymentRate: 0.65,

  leaveRequests: 25,
  notificationsPerUser: 2,

  assets: 40,
  assetAssignmentRate: 0.5,

  reportCardTerms: 1,
  auditLogs: 50
};

export const PROFILES = {
  tiny: { teachers: 3, students: 12, parents: 8, classes: 2, subjects: 4, subjectsPerClass: 2, studentsPerClass: 6, attendanceDays: 5, conversations: 4, assets: 6, leaveRequests: 4, announcements: 4, calendarEvents: 5, auditLogs: 10 },
  small: { teachers: 6, students: 40, parents: 25, classes: 4, subjects: 6, subjectsPerClass: 3, studentsPerClass: 10, attendanceDays: 10, conversations: 10, assets: 15, leaveRequests: 10, announcements: 8, calendarEvents: 10, auditLogs: 25 },
  medium: {},
  large: { teachers: 40, students: 600, parents: 400, classes: 30, subjects: 14, subjectsPerClass: 6, studentsPerClass: 24, attendanceDays: 40, conversations: 120, assets: 150, leaveRequests: 100, announcements: 40, calendarEvents: 60, auditLogs: 200 },
  huge: { teachers: 120, students: 2500, parents: 1600, classes: 100, subjects: 16, subjectsPerClass: 6, studentsPerClass: 28, attendanceDays: 60, conversations: 400, assets: 500, leaveRequests: 400, announcements: 80, calendarEvents: 120, auditLogs: 600 }
};

export const resolveSizes = ({ profile = 'medium', scale = 1, overrides = {} } = {}) => {
  const base = { ...DEFAULT_SIZES, ...(PROFILES[profile] || {}) };

  const scaled = Object.fromEntries(
    Object.entries(base).map(([key, value]) => {
      // Rates are probabilities — scaling them would push them out of 0..1.
      if (key.endsWith('Rate')) return [key, value];
      return [key, Math.max(0, Math.round(value * scale))];
    })
  );

  const merged = { ...scaled, ...overrides };

  // A class cannot take more subjects than exist, and the enrollment target cannot
  // exceed the student body.
  merged.subjectsPerClass = Math.min(merged.subjectsPerClass, merged.subjects);
  merged.studentsPerClass = Math.min(merged.studentsPerClass, merged.students);

  return merged;
};

// --- helpers ----------------------------------------------------------------

const ACADEMIC_YEAR = '2026-2027';
const SECTIONS = ['A', 'B', 'C', 'D'];

const emailFor = (rng, first, last, role, index) =>
  `${first}.${last}.${role}${index}`.toLowerCase().replace(/[^a-z0-9.]/g, '') + '@school.local';

const chunk = (items, size) => {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
};

export { chunk };

// --- the factory ------------------------------------------------------------

/**
 * Builds every row for a full dataset.
 *
 * @returns {{ tables: Record<string, object[]>, logins: object[], stats: Record<string, number> }}
 *   `tables` is keyed by table name **in insertion order** — dependencies first.
 */
export const buildDataset = ({ sizes = DEFAULT_SIZES, seed = 1, now = new Date('2026-07-26T09:00:00.000Z') } = {}) => {
  const rng = createRng(seed);
  const uuid = createUuidFactory(rng);

  const users = [];
  const logins = [];
  let userIndex = 0;

  const makeUser = (role) => {
    const first = rng.pick(FIRST_NAMES);
    const last = rng.pick(LAST_NAMES);
    userIndex += 1;

    const row = {
      id: uuid(),
      auth_user_id: uuid(),
      full_name: `${first} ${last}`,
      email: emailFor(rng, first, last, role, userIndex),
      role
    };

    users.push(row);
    return row;
  };

  // --- identities -----------------------------------------------------------

  const adminUsers = Array.from({ length: sizes.admins }, () => makeUser('admin'));
  const teacherUsers = Array.from({ length: sizes.teachers }, () => makeUser('teacher'));
  const studentUsers = Array.from({ length: sizes.students }, () => makeUser('student'));
  const parentUsers = Array.from({ length: sizes.parents }, () => makeUser('parent'));

  const teachers = teacherUsers.map((user, i) => ({
    id: uuid(),
    user_id: user.id,
    teacher_code: `TCH-${String(i + 1).padStart(4, '0')}`,
    specialization: rng.pick(SPECIALIZATIONS),
    phone: `+1-555-${String(rng.int(1000, 9999))}`
  }));

  const students = studentUsers.map((user, i) => ({
    id: uuid(),
    user_id: user.id,
    student_code: `STU-${String(i + 1).padStart(5, '0')}`,
    date_of_birth: toDateOnly(addDays(new Date('2010-01-01T00:00:00.000Z'), rng.int(0, 365 * 5))),
    gender: rng.weighted([['female', 5], ['male', 5], ['other', 1]]),
    phone: `+1-555-${String(rng.int(1000, 9999))}`,
    address: `${rng.int(1, 200)} ${rng.pick(LAST_NAMES)} Street`
  }));

  const parents = parentUsers.map((user) => ({
    id: uuid(),
    user_id: user.id,
    phone: `+1-555-${String(rng.int(1000, 9999))}`,
    address: `${rng.int(1, 200)} ${rng.pick(LAST_NAMES)} Avenue`
  }));

  // Composite PK (student_id, parent_id) — a pair may appear only once.
  const studentParents = [];
  const linkSeen = new Set();
  if (parents.length) {
    students.forEach((student) => {
      const linked = rng.sample(parents, Math.min(sizes.parentLinksPerStudent, parents.length));
      linked.forEach((parent, index) => {
        const key = `${student.id}:${parent.id}`;
        if (linkSeen.has(key)) return;
        linkSeen.add(key);
        studentParents.push({
          student_id: student.id,
          parent_id: parent.id,
          relationship_type: index === 0 ? 'guardian' : 'parent'
        });
      });
    });
  }

  // --- academic structure ---------------------------------------------------

  const subjects = rng.sample(SUBJECT_CATALOGUE, Math.min(sizes.subjects, SUBJECT_CATALOGUE.length))
    .map(([name, code], i) => ({
      id: uuid(),
      subject_name: name,
      subject_code: `${code}-${i + 1}`
    }));

  const classes = Array.from({ length: sizes.classes }, (_, i) => ({
    id: uuid(),
    class_name: `Grade ${7 + (i % 6)} - ${SECTIONS[i % SECTIONS.length]}`,
    grade_level: String(7 + (i % 6)),
    section: SECTIONS[i % SECTIONS.length],
    academic_year: ACADEMIC_YEAR,
    homeroom_teacher_id: teachers.length ? rng.pick(teachers).id : null
  }));

  // unique (class_id, subject_id)
  const classSubjects = [];
  classes.forEach((klass) => {
    const chosen = rng.sample(subjects, Math.min(sizes.subjectsPerClass, subjects.length));
    chosen.forEach((subject) => {
      if (!teachers.length) return;
      classSubjects.push({
        id: uuid(),
        class_id: klass.id,
        subject_id: subject.id,
        teacher_id: rng.pick(teachers).id
      });
    });
  });

  // unique (student_id, class_id)
  const enrollments = [];
  const enrollmentsByClass = new Map();
  const classesByStudent = new Map();
  classes.forEach((klass) => {
    const cohort = rng.sample(students, Math.min(sizes.studentsPerClass, students.length));
    enrollmentsByClass.set(klass.id, cohort);
    cohort.forEach((student) => {
      enrollments.push({ id: uuid(), student_id: student.id, class_id: klass.id });
      if (!classesByStudent.has(student.id)) classesByStudent.set(student.id, []);
      classesByStudent.get(student.id).push(klass.id);
    });
  });

  // unique (class_subject_id, day_of_week, start_time, end_time); day 1..7; end > start
  const timetableEntries = [];
  classSubjects.forEach((cs) => {
    const slots = rng.sample([1, 2, 3, 4, 5], Math.min(sizes.timetableEntriesPerClassSubject, 5));
    slots.forEach((day, index) => {
      const startHour = 8 + ((index * 2) % 8);
      timetableEntries.push({
        id: uuid(),
        class_subject_id: cs.id,
        day_of_week: day,
        start_time: `${String(startHour).padStart(2, '0')}:00:00`,
        end_time: `${String(startHour + 1).padStart(2, '0')}:00:00`,
        room: rng.pick(ROOMS),
        period_label: `Period ${index + 1}`
      });
    });
  });

  // --- attendance -----------------------------------------------------------

  // unique (student_id, class_id, date); status includes 'excused' but the API only
  // ever writes it via leave approval, so generated rows stay within the taught values.
  const attendance = [];
  const schoolDays = recentSchoolDays(now, sizes.attendanceDays);
  classes.forEach((klass) => {
    const cohort = enrollmentsByClass.get(klass.id) || [];
    schoolDays.forEach((day) => {
      cohort.forEach((student) => {
        const status = rng.bool(sizes.attendancePresentRate)
          ? 'present'
          : rng.weighted([['absent', 5], ['late', 4], ['excused', 1]]);
        attendance.push({
          id: uuid(),
          student_id: student.id,
          class_id: klass.id,
          date: toDateOnly(day),
          status,
          marked_by: status === 'excused' ? null : rng.pick(teachers)?.id ?? null
        });
      });
    });
  });

  // --- coursework -----------------------------------------------------------

  const assignments = [];
  const materials = [];
  classSubjects.forEach((cs) => {
    for (let i = 0; i < sizes.assignmentsPerClassSubject; i += 1) {
      assignments.push({
        id: uuid(),
        class_subject_id: cs.id,
        title: `${rng.pick(ASSIGNMENT_TOPICS)} ${i + 1}`,
        description: 'Complete the tasks set in class and submit before the deadline.',
        due_date: addDays(now, rng.int(-20, 25)).toISOString(),
        created_by: cs.teacher_id
      });
    }
    for (let i = 0; i < sizes.materialsPerClassSubject; i += 1) {
      materials.push({
        id: uuid(),
        class_subject_id: cs.id,
        title: `${rng.pick(MATERIAL_TOPICS)} ${i + 1}`,
        description: 'Supporting material for this unit.',
        resource_url: `https://materials.school.local/${uuid().slice(0, 8)}`,
        created_by: cs.teacher_id
      });
    }
  });

  const classSubjectById = new Map(classSubjects.map((cs) => [cs.id, cs]));

  // unique (assignment_id, student_id) for both submissions and grades
  const submissions = [];
  const grades = [];
  assignments.forEach((assignment) => {
    const cs = classSubjectById.get(assignment.class_subject_id);
    const cohort = enrollmentsByClass.get(cs.class_id) || [];

    cohort.forEach((student) => {
      if (!rng.bool(sizes.submissionRate)) return;

      submissions.push({
        id: uuid(),
        assignment_id: assignment.id,
        student_id: student.id,
        submission_text: 'Please find my completed work attached.',
        submission_url: null,
        status: rng.weighted([['submitted', 8], ['returned', 2]])
      });

      if (rng.bool(sizes.gradeRate)) {
        grades.push({
          id: uuid(),
          assignment_id: assignment.id,
          student_id: student.id,
          score: rng.decimal(35, 100, 2),
          feedback: rng.pick([
            'Well structured and clearly argued.',
            'Good effort — check your working.',
            'Meets the criteria; expand the conclusion.',
            'Strong analysis throughout.'
          ]),
          graded_by: cs.teacher_id
        });
      }
    });
  });

  // --- quizzes --------------------------------------------------------------

  const buildQuestion = () => {
    const type = rng.weighted([['multiple_choice', 4], ['essay', 1]]);
    const base = {
      id: uuid(),
      prompt: rng.pick([
        'Which of these best describes the process?',
        'Identify the correct definition.',
        'What is the result of the calculation?',
        'Explain the main cause in your own words.'
      ]),
      question_type: type,
      points: rng.int(1, 5),
      sort_order: 1
    };

    if (type === 'multiple_choice') {
      // CHECK: multiple_choice needs >= 2 options and a non-null correct_option.
      const options = ['Option A', 'Option B', 'Option C', 'Option D'].slice(0, rng.int(2, 4));
      return { ...base, options, correct_option: rng.int(0, options.length - 1), expected_answer: null };
    }
    return { ...base, options: [], correct_option: null, expected_answer: 'A short written response.' };
  };

  const quizBankQuestions = [];
  teachers.forEach((teacher) => {
    const owned = classSubjects.filter((cs) => cs.teacher_id === teacher.id);
    for (let i = 0; i < sizes.quizBankQuestionsPerTeacher; i += 1) {
      const q = buildQuestion();
      quizBankQuestions.push({
        id: uuid(),
        teacher_id: teacher.id,
        class_subject_id: owned.length ? rng.pick(owned).id : null,
        prompt: q.prompt,
        question_type: q.question_type,
        options: q.options,
        correct_option: q.correct_option,
        expected_answer: q.expected_answer,
        default_points: q.points
      });
    }
  });

  const quizzes = [];
  classSubjects.forEach((cs) => {
    for (let i = 0; i < sizes.quizzesPerClassSubject; i += 1) {
      const questions = Array.from({ length: sizes.questionsPerQuiz }, (_, index) => ({
        ...buildQuestion(),
        sort_order: index + 1
      }));

      quizzes.push({
        id: uuid(),
        class_subject_id: cs.id,
        title: `Unit ${i + 1} Quiz`,
        description: 'Short assessment covering the current unit.',
        questions,
        available_from: addDays(now, -30).toISOString(),
        due_date: addDays(now, rng.int(-5, 30)).toISOString(),
        time_limit_minutes: rng.pick([15, 20, 30, 45]),
        attempt_limit: rng.int(1, 3),
        created_by: cs.teacher_id
      });
    }
  });

  // unique (quiz_id, student_id, attempt_number)
  const quizAttempts = [];
  quizzes.forEach((quiz) => {
    const cs = classSubjectById.get(quiz.class_subject_id);
    const cohort = enrollmentsByClass.get(cs.class_id) || [];

    cohort.forEach((student) => {
      if (!rng.bool(sizes.quizAttemptRate)) return;

      const maxScore = quiz.questions.reduce((sum, q) => sum + Number(q.points || 1), 0);
      const hasEssay = quiz.questions.some((q) => q.question_type === 'essay');

      const answers = quiz.questions.map((q) => {
        const correct = q.question_type === 'multiple_choice' && rng.bool(0.65);
        return {
          question_id: q.id,
          question_type: q.question_type,
          selected_option: q.question_type === 'multiple_choice'
            ? (correct ? q.correct_option : rng.int(0, Math.max(0, (q.options?.length || 1) - 1)))
            : null,
          response_text: q.question_type === 'essay' ? 'My written answer to this question.' : null,
          auto_score: correct ? Number(q.points || 1) : 0,
          manual_score: 0,
          review_comment: null
        };
      });

      const autoScore = answers.reduce((sum, a) => sum + Number(a.auto_score || 0), 0);
      const graded = !hasEssay || rng.bool(0.5);
      const manualScore = graded && hasEssay
        ? quiz.questions.filter((q) => q.question_type === 'essay').reduce((sum, q) => sum + rng.int(0, q.points), 0)
        : 0;

      quizAttempts.push({
        id: uuid(),
        quiz_id: quiz.id,
        student_id: student.id,
        attempt_number: 1,
        answers,
        status: graded ? 'graded' : 'needs_grading',
        auto_score: autoScore,
        manual_score: manualScore,
        score: autoScore + manualScore,
        max_score: maxScore,
        feedback: graded ? 'Reviewed.' : null,
        graded_by: graded ? cs.teacher_id : null,
        graded_at: graded ? now.toISOString() : null
      });
    });
  });

  // --- communication --------------------------------------------------------

  // target_role excludes 'parent' — the CHECK constraint rejects it.
  const TARGET_ROLES = [null, 'admin', 'teacher', 'student'];

  const announcements = Array.from({ length: sizes.announcements }, () => ({
    id: uuid(),
    title: rng.pick(ANNOUNCEMENT_TITLES),
    content: 'Please read this notice carefully and contact the office with any questions.',
    target_role: rng.pick(TARGET_ROLES),
    class_id: rng.bool(0.3) && classes.length ? rng.pick(classes).id : null,
    posted_by: adminUsers.length ? rng.pick(adminUsers).id : null
  }));

  const calendarEvents = Array.from({ length: sizes.calendarEvents }, () => {
    const [title, type] = rng.pick(EVENT_TITLES);
    const start = addDays(now, rng.int(-30, 60));
    const end = new Date(start.getTime() + rng.int(1, 6) * 60 * 60 * 1000);
    return {
      id: uuid(),
      title,
      description: 'Scheduled school event.',
      event_type: type,
      starts_at: start.toISOString(),
      ends_at: end.toISOString(),
      location: rng.pick(ROOMS),
      class_id: rng.bool(0.25) && classes.length ? rng.pick(classes).id : null,
      target_role: rng.pick(TARGET_ROLES),
      created_by: adminUsers.length ? rng.pick(adminUsers).id : null
    };
  });

  const usersById = new Map(users.map((u) => [u.id, u]));
  const teacherUserById = new Map(teachers.map((t) => [t.id, usersById.get(t.user_id)]));

  const discussionThreads = [];
  const discussionMessages = [];
  classSubjects.forEach((cs) => {
    for (let i = 0; i < sizes.discussionThreadsPerClassSubject; i += 1) {
      const teacherUser = teacherUserById.get(cs.teacher_id);
      if (!teacherUser) continue;

      const thread = {
        id: uuid(),
        class_subject_id: cs.id,
        title: rng.pick(DISCUSSION_TITLES),
        body: 'Post your questions in this thread.',
        created_by_user_id: teacherUser.id,
        created_by_role: 'teacher',
        locked: rng.bool(0.1)
      };
      discussionThreads.push(thread);

      const cohort = enrollmentsByClass.get(cs.class_id) || [];
      for (let m = 0; m < sizes.messagesPerDiscussionThread; m += 1) {
        const fromStudent = cohort.length > 0 && rng.bool(0.6);
        const author = fromStudent
          ? usersById.get(rng.pick(cohort).user_id)
          : teacherUser;
        if (!author) continue;

        discussionMessages.push({
          id: uuid(),
          thread_id: thread.id,
          message: rng.pick(MESSAGE_BODIES),
          created_by_user_id: author.id,
          created_by_role: author.role
        });
      }
    }
  });

  // Conversations: composite PK on participants, so each pair is added once.
  const conversations = [];
  const conversationParticipants = [];
  const directMessages = [];
  const pairSeen = new Set();

  const conversationCandidates = [...parentUsers, ...teacherUsers, ...adminUsers];
  for (let i = 0; i < sizes.conversations && conversationCandidates.length >= 2; i += 1) {
    const [a, b] = rng.sample(conversationCandidates, 2);
    const key = [a.id, b.id].sort().join(':');
    if (pairSeen.has(key)) continue;
    pairSeen.add(key);

    const conversation = { id: uuid(), type: 'direct', title: null };
    conversations.push(conversation);
    conversationParticipants.push(
      { conversation_id: conversation.id, user_id: a.id },
      { conversation_id: conversation.id, user_id: b.id }
    );

    for (let m = 0; m < sizes.messagesPerConversation; m += 1) {
      directMessages.push({
        id: uuid(),
        conversation_id: conversation.id,
        sender_id: rng.bool() ? a.id : b.id,
        body: rng.pick(MESSAGE_BODIES),
        read_at: rng.bool(0.5) ? now.toISOString() : null
      });
    }
  }

  // --- billing --------------------------------------------------------------

  const invoices = [];
  const payments = [];
  students.forEach((student) => {
    const studentUser = usersById.get(student.user_id);
    for (let i = 0; i < sizes.invoicesPerStudent; i += 1) {
      const amount = rng.decimal(150, 2400, 2);
      const invoice = {
        id: uuid(),
        user_id: studentUser.id,
        title: rng.pick(['Term Tuition', 'Lab Fee', 'Trip Contribution', 'Materials Levy']),
        description: 'Issued by the finance office.',
        amount,
        status: 'pending',
        due_date: toDateOnly(addDays(now, rng.int(-30, 60)))
      };

      if (rng.bool(sizes.paymentRate)) {
        payments.push({
          id: uuid(),
          invoice_id: invoice.id,
          amount,
          payment_method: rng.weighted([['card', 5], ['bank_transfer', 3], ['cash', 1], ['stripe', 2], ['paypal', 1]]),
          payment_date: addDays(now, rng.int(-25, 0)).toISOString(),
          status: 'completed',
          transaction_id: `txn_${uuid().slice(0, 12)}`
        });
        // Fully settled, so the invoice status matches what syncInvoiceStatus would write.
        invoice.status = 'paid';
      } else if (new Date(invoice.due_date) < now) {
        invoice.status = 'overdue';
      }

      invoices.push(invoice);
    }
  });

  // --- leave, notifications, assets ----------------------------------------

  const leaveRequests = Array.from({ length: sizes.leaveRequests }, () => {
    const student = students.length ? rng.pick(students) : null;
    const requesterUser = student ? usersById.get(student.user_id) : rng.pick(users);
    const start = addDays(now, rng.int(-40, 20));
    const end = addDays(start, rng.int(0, 4));
    const status = rng.weighted([['pending', 3], ['approved', 4], ['rejected', 2]]);

    return {
      id: uuid(),
      user_id: requesterUser.id,
      student_id: student?.id ?? null,
      start_date: toDateOnly(start),
      end_date: toDateOnly(end),
      reason: rng.pick(LEAVE_REASONS),
      doctor_note_url: rng.bool(0.3) ? `https://notes.school.local/${uuid().slice(0, 8)}` : null,
      status,
      review_comment: status === 'rejected' ? 'Insufficient supporting documentation.' : null,
      reviewed_by: status === 'pending' ? null : (adminUsers.length ? rng.pick(adminUsers).id : null),
      reviewed_at: status === 'pending' ? null : now.toISOString()
    };
  });

  const NOTIFICATION_TYPES = ['system', 'message', 'billing', 'academic', 'attendance', 'leave'];
  const notifications = [];
  users.forEach((user) => {
    for (let i = 0; i < sizes.notificationsPerUser; i += 1) {
      const type = rng.pick(NOTIFICATION_TYPES);
      notifications.push({
        id: uuid(),
        user_id: user.id,
        title: `Update: ${type}`,
        message: 'There is an update waiting for you in the portal.',
        type,
        is_read: rng.bool(0.4),
        link: null
      });
    }
  });

  const assets = Array.from({ length: sizes.assets }, (_, i) => {
    const [name, type] = rng.pick(ASSET_NAMES);
    return {
      id: uuid(),
      name,
      asset_type: type,
      serial_number: `SN-${String(i + 1).padStart(6, '0')}`,
      description: 'School inventory item.',
      status: 'available',
      purchase_date: toDateOnly(addDays(now, -rng.int(30, 900)))
    };
  });

  const assetAssignments = [];
  assets.forEach((asset) => {
    if (!rng.bool(sizes.assetAssignmentRate) || !users.length) return;

    const holder = rng.pick(users);
    const assignedDate = addDays(now, -rng.int(1, 120));
    const returned = rng.bool(0.4);

    assetAssignments.push({
      id: uuid(),
      asset_id: asset.id,
      user_id: holder.id,
      assigned_date: assignedDate.toISOString(),
      due_date: addDays(assignedDate, 60).toISOString(),
      return_date: returned ? addDays(assignedDate, rng.int(1, 55)).toISOString() : null,
      status: returned ? 'returned' : rng.weighted([['active', 5], ['overdue', 1]]),
      condition_on_checkout: 'good',
      condition_on_return: returned ? rng.pick(['good', 'fair', 'damaged']) : null,
      assigned_by: adminUsers.length ? rng.pick(adminUsers).id : null
    });

    if (!returned) asset.status = 'assigned';
  });

  // --- report cards ---------------------------------------------------------

  // unique (student_id, class_id, term_label, academic_year)
  const reportCards = [];
  const reportCardEntries = [];
  const terms = ['Term 1', 'Term 2', 'Term 3'].slice(0, sizes.reportCardTerms);

  classes.forEach((klass) => {
    const cohort = enrollmentsByClass.get(klass.id) || [];
    const classSubjectsForClass = classSubjects.filter((cs) => cs.class_id === klass.id);

    cohort.forEach((student) => {
      terms.forEach((term) => {
        const card = {
          id: uuid(),
          student_id: student.id,
          class_id: klass.id,
          term_label: term,
          academic_year: ACADEMIC_YEAR,
          status: rng.weighted([['published', 3], ['draft', 1]]),
          overall_average: rng.decimal(45, 96, 2),
          attendance_rate: rng.decimal(70, 100, 2),
          teacher_comment: 'Consistent effort across the term.',
          admin_comment: null,
          generated_by: adminUsers.length ? rng.pick(adminUsers).id : null,
          published_at: null
        };
        if (card.status === 'published') card.published_at = now.toISOString();
        reportCards.push(card);

        classSubjectsForClass.forEach((cs) => {
          const overall = rng.decimal(40, 98, 2);
          reportCardEntries.push({
            id: uuid(),
            report_card_id: card.id,
            class_subject_id: cs.id,
            coursework_average: rng.decimal(40, 98, 2),
            quiz_average: rng.decimal(40, 98, 2),
            overall_score: overall,
            letter_grade: overall >= 90 ? 'A' : overall >= 80 ? 'B' : overall >= 70 ? 'C' : overall >= 60 ? 'D' : 'E',
            remarks: null
          });
        });
      });
    });
  });

  // --- audit logs -----------------------------------------------------------

  const AUDIT_RESOURCES = ['users', 'students', 'classes', 'grades', 'attendance', 'invoices', 'assets'];
  const auditLogs = Array.from({ length: sizes.auditLogs }, () => {
    const actor = rng.pick(users);
    const resource = rng.pick(AUDIT_RESOURCES);
    const action = rng.pick(['POST', 'PUT', 'DELETE']);
    const statusCode = rng.weighted([[200, 6], [201, 3], [400, 1], [403, 1]]);

    return {
      id: uuid(),
      actor_user_id: actor.id,
      actor_role: actor.role,
      action,
      resource,
      resource_id: uuid(),
      path: `/api/${resource}`,
      status_code: statusCode,
      success: statusCode < 400,
      ip_address: `10.0.${rng.int(0, 255)}.${rng.int(1, 254)}`,
      user_agent: 'Mozilla/5.0 (populate script)',
      metadata: { duration_ms: rng.int(5, 400), generated: true }
    };
  });

  // Insertion order matters: parents before children.
  const tables = {
    users,
    students,
    teachers,
    parents,
    student_parents: studentParents,
    subjects,
    classes,
    class_subjects: classSubjects,
    enrollments,
    timetable_entries: timetableEntries,
    attendance,
    assignments,
    materials,
    submissions,
    grades,
    quiz_bank_questions: quizBankQuestions,
    quizzes,
    quiz_attempts: quizAttempts,
    announcements,
    calendar_events: calendarEvents,
    discussion_threads: discussionThreads,
    discussion_messages: discussionMessages,
    conversations,
    conversation_participants: conversationParticipants,
    direct_messages: directMessages,
    invoices,
    payments,
    leave_requests: leaveRequests,
    notifications,
    assets,
    asset_assignments: assetAssignments,
    report_cards: reportCards,
    report_card_entries: reportCardEntries,
    audit_logs: auditLogs
  };

  const stats = Object.fromEntries(Object.entries(tables).map(([name, rows]) => [name, rows.length]));

  return { tables, logins, stats };
};

/** Tables in the order they must be deleted (children first). */
export const TRUNCATE_ORDER = [
  'audit_logs', 'report_card_entries', 'report_cards', 'asset_assignments', 'assets',
  'notifications', 'leave_requests', 'payments', 'invoices', 'direct_messages',
  'conversation_participants', 'conversations', 'discussion_messages', 'discussion_threads',
  'calendar_events', 'announcements', 'quiz_attempts', 'quizzes', 'quiz_bank_questions',
  'grades', 'submissions', 'materials', 'assignments', 'attendance', 'timetable_entries',
  'enrollments', 'class_subjects', 'classes', 'subjects', 'student_parents',
  'parents', 'teachers', 'students', 'users'
];
