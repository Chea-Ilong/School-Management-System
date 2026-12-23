import { supabaseAdmin } from '../src/shared/config/supabaseClient.js';

const DEMO_PASSWORDS = {
  admin: 'Admin123!',
  teacher: 'Teacher123!',
  student: 'Student123!',
  parent: 'Parent123!'
};

const findAuthUserByEmail = async (email) => {
  let page = 1;

  while (true) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;

    const match = data.users.find((user) => user.email?.toLowerCase() === email.toLowerCase());
    if (match) return match;
    if (data.users.length < 200) return null;

    page += 1;
  }
};

const ensureAuthUser = async ({ email, password }) => {
  const existing = await findAuthUserByEmail(email);
  if (existing) return existing;

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true
  });

  if (error) throw error;
  return data.user;
};

const getSingle = async (table, match) => {
  let query = supabaseAdmin.from(table).select('*');
  for (const [key, value] of Object.entries(match)) {
    query = query.eq(key, value);
  }

  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  return data;
};

const ensureRow = async (table, match, payload) => {
  const existing = await getSingle(table, match);
  if (existing) return existing;

  const { data, error } = await supabaseAdmin.from(table).insert(payload).select('*').single();
  if (error) throw error;
  return data;
};

const ensureReportCard = async ({ studentId, classId, termLabel, academicYear, payload, entries }) => {
  const reportCard = await ensureRow(
    'report_cards',
    { student_id: studentId, class_id: classId, term_label: termLabel, academic_year: academicYear },
    {
      student_id: studentId,
      class_id: classId,
      term_label: termLabel,
      academic_year: academicYear,
      ...payload
    }
  );

  for (const entry of entries) {
    await ensureRow(
      'report_card_entries',
      { report_card_id: reportCard.id, class_subject_id: entry.class_subject_id },
      {
        report_card_id: reportCard.id,
        ...entry
      }
    );
  }

  return reportCard;
};

const ensureAccount = async ({ email, password, fullName, role }) => {
  const authUser = await ensureAuthUser({ email, password });
  const appUser = await ensureRow(
    'users',
    { email },
    {
      auth_user_id: authUser.id,
      full_name: fullName,
      email,
      role
    }
  );

  return { authUser, appUser };
};

const ensureTeacherAccount = async ({ email, fullName, teacherCode, specialization, phone }) => {
  const { appUser } = await ensureAccount({
    email,
    password: DEMO_PASSWORDS.teacher,
    fullName,
    role: 'teacher'
  });

  const profile = await ensureRow(
    'teachers',
    { user_id: appUser.id },
    {
      user_id: appUser.id,
      teacher_code: teacherCode,
      specialization,
      phone
    }
  );

  return { appUser, profile };
};

const ensureStudentAccount = async ({ email, fullName, studentCode, dateOfBirth, gender, phone, address }) => {
  const { appUser } = await ensureAccount({
    email,
    password: DEMO_PASSWORDS.student,
    fullName,
    role: 'student'
  });

  const profile = await ensureRow(
    'students',
    { user_id: appUser.id },
    {
      user_id: appUser.id,
      student_code: studentCode,
      date_of_birth: dateOfBirth,
      gender,
      phone,
      address
    }
  );

  return { appUser, profile };
};

const ensureParentAccount = async ({ email, fullName, phone, address }) => {
  const { appUser } = await ensureAccount({
    email,
    password: DEMO_PASSWORDS.parent,
    fullName,
    role: 'parent'
  });

  const profile = await ensureRow(
    'parents',
    { user_id: appUser.id },
    {
      user_id: appUser.id,
      phone,
      address
    }
  );

  return { appUser, profile };
};

const ensureDirectConversationBetween = async (userAId, userBId) => {
  const { data: aRows, error: aError } = await supabaseAdmin
    .from('conversation_participants')
    .select('conversation_id')
    .eq('user_id', userAId);
  if (aError) throw aError;

  const conversationIds = (aRows || []).map((row) => row.conversation_id);

  if (conversationIds.length) {
    const { data: bRows, error: bError } = await supabaseAdmin
      .from('conversation_participants')
      .select('conversation_id')
      .eq('user_id', userBId)
      .in('conversation_id', conversationIds);
    if (bError) throw bError;

    const sharedConversationId = (bRows || [])[0]?.conversation_id;
    if (sharedConversationId) return sharedConversationId;
  }

  const { data: createdConversation, error: createConversationError } = await supabaseAdmin
    .from('conversations')
    .insert({ type: 'direct' })
    .select('id')
    .single();
  if (createConversationError) throw createConversationError;

  const { error: participantError } = await supabaseAdmin
    .from('conversation_participants')
    .insert([
      { conversation_id: createdConversation.id, user_id: userAId },
      { conversation_id: createdConversation.id, user_id: userBId }
    ]);
  if (participantError) throw participantError;

  return createdConversation.id;
};

const admin = await ensureAccount({
  email: 'admin@school.local',
  password: DEMO_PASSWORDS.admin,
  fullName: 'System Admin',
  role: 'admin'
});

const teachers = {
  avery: await ensureTeacherAccount({
    email: 'teacher@school.local',
    fullName: 'Avery Teacher',
    teacherCode: 'T-1001',
    specialization: 'Mathematics',
    phone: '+1-555-0101'
  }),
  morgan: await ensureTeacherAccount({
    email: 'science.teacher@school.local',
    fullName: 'Morgan Chen',
    teacherCode: 'T-1002',
    specialization: 'Integrated Science',
    phone: '+1-555-0103'
  }),
  priya: await ensureTeacherAccount({
    email: 'english.teacher@school.local',
    fullName: 'Priya Nair',
    teacherCode: 'T-1003',
    specialization: 'English Language Arts',
    phone: '+1-555-0104'
  })
};

const students = {
  jordan: await ensureStudentAccount({
    email: 'student@school.local',
    fullName: 'Jordan Student',
    studentCode: 'S-1001',
    dateOfBirth: '2010-02-14',
    gender: 'female',
    phone: '+1-555-0102',
    address: '123 Campus Road'
  }),
  maria: await ensureStudentAccount({
    email: 'maria.garcia@school.local',
    fullName: 'Maria Garcia',
    studentCode: 'S-1002',
    dateOfBirth: '2010-06-08',
    gender: 'female',
    phone: '+1-555-0112',
    address: '15 River Street'
  }),
  noah: await ensureStudentAccount({
    email: 'noah.lee@school.local',
    fullName: 'Noah Lee',
    studentCode: 'S-1003',
    dateOfBirth: '2009-11-21',
    gender: 'male',
    phone: '+1-555-0113',
    address: '48 Pine Avenue'
  }),
  sara: await ensureStudentAccount({
    email: 'sara.kim@school.local',
    fullName: 'Sara Kim',
    studentCode: 'S-1004',
    dateOfBirth: '2009-09-03',
    gender: 'female',
    phone: '+1-555-0114',
    address: '82 Orchard Lane'
  })
};

const parents = {
  olivia: await ensureParentAccount({
    email: 'parent@school.local',
    fullName: 'Olivia Parent',
    phone: '+1-555-0201',
    address: '123 Campus Road'
  }),
  daniel: await ensureParentAccount({
    email: 'daniel.parent@school.local',
    fullName: 'Daniel Parent',
    phone: '+1-555-0202',
    address: '48 Pine Avenue'
  })
};

for (const link of [
  { student: 'jordan', parent: 'olivia', relationship_type: 'mother' },
  { student: 'maria', parent: 'olivia', relationship_type: 'guardian' },
  { student: 'noah', parent: 'daniel', relationship_type: 'father' },
  { student: 'sara', parent: 'daniel', relationship_type: 'father' }
]) {
  await ensureRow(
    'student_parents',
    {
      student_id: students[link.student].profile.id,
      parent_id: parents[link.parent].profile.id
    },
    {
      student_id: students[link.student].profile.id,
      parent_id: parents[link.parent].profile.id,
      relationship_type: link.relationship_type
    }
  );
}

const classes = {
  grade9A: await ensureRow(
    'classes',
    { class_name: 'Grade 9A', academic_year: '2025-2026' },
    {
      class_name: 'Grade 9A',
      grade_level: '9',
      section: 'A',
      academic_year: '2025-2026',
      homeroom_teacher_id: teachers.avery.profile.id
    }
  ),
  grade10B: await ensureRow(
    'classes',
    { class_name: 'Grade 10B', academic_year: '2025-2026' },
    {
      class_name: 'Grade 10B',
      grade_level: '10',
      section: 'B',
      academic_year: '2025-2026',
      homeroom_teacher_id: teachers.priya.profile.id
    }
  )
};

const subjects = {
  math: await ensureRow(
    'subjects',
    { subject_code: 'MATH-09' },
    { subject_name: 'Mathematics', subject_code: 'MATH-09' }
  ),
  science: await ensureRow(
    'subjects',
    { subject_code: 'SCI-09' },
    { subject_name: 'Integrated Science', subject_code: 'SCI-09' }
  ),
  english: await ensureRow(
    'subjects',
    { subject_code: 'ENG-10' },
    { subject_name: 'English Language Arts', subject_code: 'ENG-10' }
  ),
  physics: await ensureRow(
    'subjects',
    { subject_code: 'PHY-10' },
    { subject_name: 'Physics', subject_code: 'PHY-10' }
  )
};

const classSubjects = {
  grade9AMath: await ensureRow(
    'class_subjects',
    { class_id: classes.grade9A.id, subject_id: subjects.math.id },
    { class_id: classes.grade9A.id, subject_id: subjects.math.id, teacher_id: teachers.avery.profile.id }
  ),
  grade9AScience: await ensureRow(
    'class_subjects',
    { class_id: classes.grade9A.id, subject_id: subjects.science.id },
    { class_id: classes.grade9A.id, subject_id: subjects.science.id, teacher_id: teachers.morgan.profile.id }
  ),
  grade10BEnglish: await ensureRow(
    'class_subjects',
    { class_id: classes.grade10B.id, subject_id: subjects.english.id },
    { class_id: classes.grade10B.id, subject_id: subjects.english.id, teacher_id: teachers.priya.profile.id }
  ),
  grade10BPhysics: await ensureRow(
    'class_subjects',
    { class_id: classes.grade10B.id, subject_id: subjects.physics.id },
    { class_id: classes.grade10B.id, subject_id: subjects.physics.id, teacher_id: teachers.morgan.profile.id }
  )
};

for (const [studentKey, classRow] of [
  ['jordan', classes.grade9A],
  ['maria', classes.grade9A],
  ['noah', classes.grade10B],
  ['sara', classes.grade10B]
]) {
  await ensureRow(
    'enrollments',
    { student_id: students[studentKey].profile.id, class_id: classRow.id },
    { student_id: students[studentKey].profile.id, class_id: classRow.id }
  );
}

const assignments = {
  quadraticWorksheet: await ensureRow(
    'assignments',
    { class_subject_id: classSubjects.grade9AMath.id, title: 'Quadratic Review Worksheet' },
    {
      class_subject_id: classSubjects.grade9AMath.id,
      title: 'Quadratic Review Worksheet',
      description: 'Solve factorisation, roots, and graph interpretation problems before Friday.',
      due_date: '2026-04-03T09:00:00Z',
      created_by: teachers.avery.profile.id
    }
  ),
  labReflection: await ensureRow(
    'assignments',
    { class_subject_id: classSubjects.grade9AScience.id, title: 'Lab Safety Reflection' },
    {
      class_subject_id: classSubjects.grade9AScience.id,
      title: 'Lab Safety Reflection',
      description: 'Write a short reflection on safe procedure during microscope work.',
      due_date: '2026-04-04T15:00:00Z',
      created_by: teachers.morgan.profile.id
    }
  ),
  persuasiveEssay: await ensureRow(
    'assignments',
    { class_subject_id: classSubjects.grade10BEnglish.id, title: 'Persuasive Essay Draft' },
    {
      class_subject_id: classSubjects.grade10BEnglish.id,
      title: 'Persuasive Essay Draft',
      description: 'Submit the first draft of your community-impact essay.',
      due_date: '2026-04-07T23:00:00Z',
      created_by: teachers.priya.profile.id
    }
  ),
  motionGraphs: await ensureRow(
    'assignments',
    { class_subject_id: classSubjects.grade10BPhysics.id, title: 'Motion Graph Analysis' },
    {
      class_subject_id: classSubjects.grade10BPhysics.id,
      title: 'Motion Graph Analysis',
      description: 'Interpret position-time and velocity-time graphs from the lab handout.',
      due_date: '2026-04-08T10:30:00Z',
      created_by: teachers.morgan.profile.id
    }
  )
};

const quizBankQuestions = {
  mathEssay: await ensureRow(
    'quiz_bank_questions',
    { teacher_id: teachers.avery.profile.id, prompt: 'Explain how to check a quadratic solution by substitution.' },
    {
      teacher_id: teachers.avery.profile.id,
      class_subject_id: classSubjects.grade9AMath.id,
      prompt: 'Explain how to check a quadratic solution by substitution.',
      question_type: 'essay',
      options: [],
      expected_answer: 'Substitute the proposed root into the original equation and confirm the result equals zero.',
      default_points: 5
    }
  ),
  scienceConcept: await ensureRow(
    'quiz_bank_questions',
    { teacher_id: teachers.morgan.profile.id, prompt: 'Which cell structure controls what enters and leaves the cell?' },
    {
      teacher_id: teachers.morgan.profile.id,
      class_subject_id: classSubjects.grade9AScience.id,
      prompt: 'Which cell structure controls what enters and leaves the cell?',
      question_type: 'multiple_choice',
      options: ['Nucleus', 'Cell membrane', 'Cytoplasm', 'Vacuole'],
      correct_option: 1,
      expected_answer: null,
      default_points: 2
    }
  ),
  englishEssay: await ensureRow(
    'quiz_bank_questions',
    { teacher_id: teachers.priya.profile.id, prompt: 'Write a strong thesis statement for a school-uniform argument.' },
    {
      teacher_id: teachers.priya.profile.id,
      class_subject_id: classSubjects.grade10BEnglish.id,
      prompt: 'Write a strong thesis statement for a school-uniform argument.',
      question_type: 'essay',
      options: [],
      expected_answer: 'A strong thesis clearly states a position and previews the main reasons supporting it.',
      default_points: 5
    }
  )
};

const quizzes = {
  mathCheckpoint: await ensureRow(
    'quizzes',
    { class_subject_id: classSubjects.grade9AMath.id, title: 'Quadratic Equations Checkpoint' },
    {
      class_subject_id: classSubjects.grade9AMath.id,
      title: 'Quadratic Equations Checkpoint',
      description: 'Short multiple-choice quiz on factorisation and roots.',
      questions: [
        {
          id: 'seed-q1',
          question_type: 'multiple_choice',
          prompt: 'Which graph shape represents a quadratic function?',
          options: ['Straight line', 'Parabola', 'Circle', 'Triangle'],
          correct_option: 1,
          points: 1,
          sort_order: 1
        },
        {
          id: 'seed-q2',
          question_type: 'multiple_choice',
          prompt: 'What are the roots of x^2 - 5x + 6 = 0?',
          options: ['1 and 6', '2 and 3', '-2 and -3', '3 and 6'],
          correct_option: 1,
          points: 2,
          sort_order: 2
        }
      ],
      available_from: '2026-03-25T00:00:00Z',
      due_date: '2026-04-10T23:59:00Z',
      time_limit_minutes: 20,
      attempt_limit: 2,
      created_by: teachers.avery.profile.id
    }
  ),
  mathReflection: await ensureRow(
    'quizzes',
    { class_subject_id: classSubjects.grade9AMath.id, title: 'Quadratic Reflection Quiz' },
    {
      class_subject_id: classSubjects.grade9AMath.id,
      title: 'Quadratic Reflection Quiz',
      description: 'Mixed quiz for multiple choice and teacher-reviewed writing.',
      questions: [
        {
          id: 'seed-reflect-q1',
          question_type: 'multiple_choice',
          prompt: 'Which coefficient controls the width of a parabola?',
          options: ['The coefficient of x^2', 'The constant term', 'The y-intercept only'],
          correct_option: 0,
          points: 2,
          sort_order: 1
        },
        {
          id: 'seed-reflect-q2',
          bank_question_id: quizBankQuestions.mathEssay.id,
          question_type: 'essay',
          prompt: quizBankQuestions.mathEssay.prompt,
          expected_answer: quizBankQuestions.mathEssay.expected_answer,
          points: 5,
          sort_order: 2
        }
      ],
      available_from: '2026-03-25T00:00:00Z',
      due_date: '2026-04-15T23:59:00Z',
      time_limit_minutes: 30,
      attempt_limit: 2,
      created_by: teachers.avery.profile.id
    }
  ),
  scienceQuiz: await ensureRow(
    'quizzes',
    { class_subject_id: classSubjects.grade9AScience.id, title: 'Cells and Systems Quiz' },
    {
      class_subject_id: classSubjects.grade9AScience.id,
      title: 'Cells and Systems Quiz',
      description: 'Checks baseline understanding of cell structures and body systems.',
      questions: [
        {
          id: 'seed-science-q1',
          bank_question_id: quizBankQuestions.scienceConcept.id,
          question_type: 'multiple_choice',
          prompt: quizBankQuestions.scienceConcept.prompt,
          options: quizBankQuestions.scienceConcept.options,
          correct_option: quizBankQuestions.scienceConcept.correct_option,
          points: 2,
          sort_order: 1
        },
        {
          id: 'seed-science-q2',
          question_type: 'multiple_choice',
          prompt: 'Which organ pumps blood through the body?',
          options: ['Lung', 'Heart', 'Kidney', 'Liver'],
          correct_option: 1,
          points: 2,
          sort_order: 2
        }
      ],
      available_from: '2026-03-26T00:00:00Z',
      due_date: '2026-04-11T23:59:00Z',
      time_limit_minutes: 15,
      attempt_limit: 1,
      created_by: teachers.morgan.profile.id
    }
  ),
  englishQuiz: await ensureRow(
    'quizzes',
    { class_subject_id: classSubjects.grade10BEnglish.id, title: 'Argument Writing Skills Quiz' },
    {
      class_subject_id: classSubjects.grade10BEnglish.id,
      title: 'Argument Writing Skills Quiz',
      description: 'Combines structure checks with a short written thesis response.',
      questions: [
        {
          id: 'seed-english-q1',
          question_type: 'multiple_choice',
          prompt: 'Which paragraph usually presents the thesis in an argument essay?',
          options: ['Introduction', 'Body paragraph 2', 'Conclusion'],
          correct_option: 0,
          points: 2,
          sort_order: 1
        },
        {
          id: 'seed-english-q2',
          bank_question_id: quizBankQuestions.englishEssay.id,
          question_type: 'essay',
          prompt: quizBankQuestions.englishEssay.prompt,
          expected_answer: quizBankQuestions.englishEssay.expected_answer,
          points: 5,
          sort_order: 2
        }
      ],
      available_from: '2026-03-27T00:00:00Z',
      due_date: '2026-04-12T23:59:00Z',
      time_limit_minutes: 25,
      attempt_limit: 2,
      created_by: teachers.priya.profile.id
    }
  ),
  physicsQuiz: await ensureRow(
    'quizzes',
    { class_subject_id: classSubjects.grade10BPhysics.id, title: 'Motion and Forces Checkpoint' },
    {
      class_subject_id: classSubjects.grade10BPhysics.id,
      title: 'Motion and Forces Checkpoint',
      description: 'Quick conceptual check on velocity, acceleration, and force diagrams.',
      questions: [
        {
          id: 'seed-physics-q1',
          question_type: 'multiple_choice',
          prompt: 'What does the slope of a distance-time graph represent?',
          options: ['Force', 'Acceleration', 'Speed', 'Mass'],
          correct_option: 2,
          points: 2,
          sort_order: 1
        },
        {
          id: 'seed-physics-q2',
          question_type: 'multiple_choice',
          prompt: 'What is the unit of force?',
          options: ['Joule', 'Newton', 'Watt', 'Volt'],
          correct_option: 1,
          points: 2,
          sort_order: 2
        }
      ],
      available_from: '2026-03-28T00:00:00Z',
      due_date: '2026-04-14T23:59:00Z',
      time_limit_minutes: 20,
      attempt_limit: 1,
      created_by: teachers.morgan.profile.id
    }
  )
};

for (const material of [
  {
    match: { class_subject_id: classSubjects.grade9AMath.id, title: 'Week 1 Algebra Slides' },
    payload: {
      class_subject_id: classSubjects.grade9AMath.id,
      title: 'Week 1 Algebra Slides',
      description: 'Introductory lesson slides, worked examples, and guided practice.',
      resource_url: 'https://example.com/materials/grade-9a-week-1-algebra-slides',
      created_by: teachers.avery.profile.id
    }
  },
  {
    match: { class_subject_id: classSubjects.grade9AScience.id, title: 'Lab Safety Guide' },
    payload: {
      class_subject_id: classSubjects.grade9AScience.id,
      title: 'Lab Safety Guide',
      description: 'Reference guide for goggles, heating, glassware, and clean-up procedure.',
      resource_url: 'https://example.com/materials/grade-9a-lab-safety-guide',
      created_by: teachers.morgan.profile.id
    }
  },
  {
    match: { class_subject_id: classSubjects.grade10BEnglish.id, title: 'Essay Planning Template' },
    payload: {
      class_subject_id: classSubjects.grade10BEnglish.id,
      title: 'Essay Planning Template',
      description: 'Outline template for claims, evidence, and commentary.',
      resource_url: 'https://example.com/materials/grade-10b-essay-planning-template',
      created_by: teachers.priya.profile.id
    }
  },
  {
    match: { class_subject_id: classSubjects.grade10BPhysics.id, title: 'Motion Graph Reference Sheet' },
    payload: {
      class_subject_id: classSubjects.grade10BPhysics.id,
      title: 'Motion Graph Reference Sheet',
      description: 'Reference examples for constant speed, acceleration, and rest.',
      resource_url: 'https://example.com/materials/grade-10b-motion-graph-reference',
      created_by: teachers.morgan.profile.id
    }
  }
]) {
  await ensureRow('materials', material.match, material.payload);
}

for (const entry of [
  { class_subject_id: classSubjects.grade9AMath.id, day_of_week: 1, start_time: '08:00:00', end_time: '09:15:00', room: 'Room 204', period_label: 'Period 1' },
  { class_subject_id: classSubjects.grade9AMath.id, day_of_week: 3, start_time: '10:00:00', end_time: '11:15:00', room: 'Room 204', period_label: 'Period 3' },
  { class_subject_id: classSubjects.grade9AScience.id, day_of_week: 2, start_time: '09:20:00', end_time: '10:35:00', room: 'Lab 2', period_label: 'Period 2' },
  { class_subject_id: classSubjects.grade9AScience.id, day_of_week: 4, start_time: '11:20:00', end_time: '12:35:00', room: 'Lab 2', period_label: 'Period 4' },
  { class_subject_id: classSubjects.grade10BEnglish.id, day_of_week: 1, start_time: '09:20:00', end_time: '10:35:00', room: 'Room 108', period_label: 'Period 2' },
  { class_subject_id: classSubjects.grade10BEnglish.id, day_of_week: 4, start_time: '13:20:00', end_time: '14:35:00', room: 'Room 108', period_label: 'Period 6' },
  { class_subject_id: classSubjects.grade10BPhysics.id, day_of_week: 2, start_time: '13:20:00', end_time: '14:35:00', room: 'Lab 1', period_label: 'Period 6' },
  { class_subject_id: classSubjects.grade10BPhysics.id, day_of_week: 5, start_time: '08:00:00', end_time: '09:15:00', room: 'Lab 1', period_label: 'Period 1' }
]) {
  await ensureRow(
    'timetable_entries',
    {
      class_subject_id: entry.class_subject_id,
      day_of_week: entry.day_of_week,
      start_time: entry.start_time,
      end_time: entry.end_time
    },
    entry
  );
}

for (const attendance of [
  { student: 'jordan', classId: classes.grade9A.id, date: '2026-04-01', status: 'present', marked_by: teachers.avery.profile.id },
  { student: 'jordan', classId: classes.grade9A.id, date: '2026-04-02', status: 'late', marked_by: teachers.avery.profile.id },
  { student: 'jordan', classId: classes.grade9A.id, date: '2026-04-03', status: 'present', marked_by: teachers.avery.profile.id },
  { student: 'maria', classId: classes.grade9A.id, date: '2026-04-01', status: 'present', marked_by: teachers.avery.profile.id },
  { student: 'maria', classId: classes.grade9A.id, date: '2026-04-02', status: 'present', marked_by: teachers.avery.profile.id },
  { student: 'maria', classId: classes.grade9A.id, date: '2026-04-03', status: 'absent', marked_by: teachers.avery.profile.id },
  { student: 'noah', classId: classes.grade10B.id, date: '2026-04-01', status: 'present', marked_by: teachers.priya.profile.id },
  { student: 'noah', classId: classes.grade10B.id, date: '2026-04-02', status: 'present', marked_by: teachers.priya.profile.id },
  { student: 'noah', classId: classes.grade10B.id, date: '2026-04-03', status: 'present', marked_by: teachers.priya.profile.id },
  { student: 'sara', classId: classes.grade10B.id, date: '2026-04-01', status: 'late', marked_by: teachers.priya.profile.id },
  { student: 'sara', classId: classes.grade10B.id, date: '2026-04-02', status: 'present', marked_by: teachers.priya.profile.id },
  { student: 'sara', classId: classes.grade10B.id, date: '2026-04-03', status: 'present', marked_by: teachers.priya.profile.id }
]) {
  await ensureRow(
    'attendance',
    { student_id: students[attendance.student].profile.id, class_id: attendance.classId, date: attendance.date },
    {
      student_id: students[attendance.student].profile.id,
      class_id: attendance.classId,
      date: attendance.date,
      status: attendance.status,
      marked_by: attendance.marked_by
    }
  );
}

for (const attempt of [
  {
    quiz_id: quizzes.mathCheckpoint.id,
    student_id: students.jordan.profile.id,
    attempt_number: 1,
    answers: [
      { question_id: 'seed-q1', question_type: 'multiple_choice', selected_option: 1, auto_score: 1, manual_score: 0 },
      { question_id: 'seed-q2', question_type: 'multiple_choice', selected_option: 1, auto_score: 2, manual_score: 0 }
    ],
    status: 'graded',
    auto_score: 3,
    manual_score: 0,
    score: 3,
    max_score: 3,
    started_at: '2026-04-02T08:05:00Z',
    submitted_at: '2026-04-02T08:25:00Z'
  },
  {
    quiz_id: quizzes.mathReflection.id,
    student_id: students.jordan.profile.id,
    attempt_number: 1,
    answers: [
      { question_id: 'seed-reflect-q1', question_type: 'multiple_choice', selected_option: 0, auto_score: 2, manual_score: 0 },
      {
        question_id: 'seed-reflect-q2',
        question_type: 'essay',
        response_text: 'I plug the value back into the quadratic equation to verify the expression equals zero.',
        auto_score: 0,
        manual_score: 4,
        review_comment: 'Clear explanation with the right checking process.'
      }
    ],
    status: 'graded',
    auto_score: 2,
    manual_score: 4,
    score: 6,
    max_score: 7,
    feedback: 'Good reasoning. Include the final numeric substitution result next time.',
    graded_by: teachers.avery.profile.id,
    graded_at: '2026-04-04T09:30:00Z',
    started_at: '2026-04-04T09:00:00Z',
    submitted_at: '2026-04-04T09:18:00Z'
  },
  {
    quiz_id: quizzes.scienceQuiz.id,
    student_id: students.maria.profile.id,
    attempt_number: 1,
    answers: [
      { question_id: 'seed-science-q1', question_type: 'multiple_choice', selected_option: 1, auto_score: 2, manual_score: 0 },
      { question_id: 'seed-science-q2', question_type: 'multiple_choice', selected_option: 1, auto_score: 2, manual_score: 0 }
    ],
    status: 'graded',
    auto_score: 4,
    manual_score: 0,
    score: 4,
    max_score: 4,
    started_at: '2026-04-03T10:05:00Z',
    submitted_at: '2026-04-03T10:16:00Z'
  },
  {
    quiz_id: quizzes.englishQuiz.id,
    student_id: students.noah.profile.id,
    attempt_number: 1,
    answers: [
      { question_id: 'seed-english-q1', question_type: 'multiple_choice', selected_option: 0, auto_score: 2, manual_score: 0 },
      {
        question_id: 'seed-english-q2',
        question_type: 'essay',
        response_text: 'School uniforms should remain required because they improve focus, reduce pressure, and support school identity.',
        auto_score: 0,
        manual_score: 4,
        review_comment: 'Strong position. Add more specific support.'
      }
    ],
    status: 'graded',
    auto_score: 2,
    manual_score: 4,
    score: 6,
    max_score: 7,
    feedback: 'Good thesis direction and clarity.',
    graded_by: teachers.priya.profile.id,
    graded_at: '2026-04-05T14:10:00Z',
    started_at: '2026-04-05T13:45:00Z',
    submitted_at: '2026-04-05T14:02:00Z'
  },
  {
    quiz_id: quizzes.physicsQuiz.id,
    student_id: students.sara.profile.id,
    attempt_number: 1,
    answers: [
      { question_id: 'seed-physics-q1', question_type: 'multiple_choice', selected_option: 2, auto_score: 2, manual_score: 0 },
      { question_id: 'seed-physics-q2', question_type: 'multiple_choice', selected_option: 1, auto_score: 2, manual_score: 0 }
    ],
    status: 'graded',
    auto_score: 4,
    manual_score: 0,
    score: 4,
    max_score: 4,
    started_at: '2026-04-06T08:00:00Z',
    submitted_at: '2026-04-06T08:16:00Z'
  }
]) {
  await ensureRow(
    'quiz_attempts',
    { quiz_id: attempt.quiz_id, student_id: attempt.student_id, attempt_number: attempt.attempt_number },
    attempt
  );
}

for (const submission of [
  {
    assignment_id: assignments.quadraticWorksheet.id,
    student_id: students.jordan.profile.id,
    submission_text: 'Completed the worksheet and attached my working notes.',
    submission_url: 'https://example.com/submissions/jordan-quadratic-review',
    status: 'submitted',
    submitted_at: '2026-04-02T08:15:00Z'
  },
  {
    assignment_id: assignments.quadraticWorksheet.id,
    student_id: students.maria.profile.id,
    submission_text: 'Submitted my solved worksheet with graph annotations.',
    submission_url: 'https://example.com/submissions/maria-quadratic-review',
    status: 'submitted',
    submitted_at: '2026-04-02T08:27:00Z'
  },
  {
    assignment_id: assignments.labReflection.id,
    student_id: students.jordan.profile.id,
    submission_text: 'I focused on equipment handling, heat safety, and clean-up responsibilities.',
    submission_url: 'https://example.com/submissions/jordan-lab-safety-reflection',
    status: 'submitted',
    submitted_at: '2026-04-03T13:20:00Z'
  },
  {
    assignment_id: assignments.persuasiveEssay.id,
    student_id: students.noah.profile.id,
    submission_text: 'Draft includes introduction, two body paragraphs, and conclusion.',
    submission_url: 'https://example.com/submissions/noah-persuasive-essay',
    status: 'submitted',
    submitted_at: '2026-04-06T18:40:00Z'
  },
  {
    assignment_id: assignments.motionGraphs.id,
    student_id: students.sara.profile.id,
    submission_text: 'Attached graph annotations and interpretation notes.',
    submission_url: 'https://example.com/submissions/sara-motion-graphs',
    status: 'submitted',
    submitted_at: '2026-04-07T09:45:00Z'
  }
]) {
  await ensureRow(
    'submissions',
    { assignment_id: submission.assignment_id, student_id: submission.student_id },
    submission
  );
}

for (const grade of [
  {
    assignment_id: assignments.quadraticWorksheet.id,
    student_id: students.jordan.profile.id,
    score: 89.5,
    feedback: 'Strong work. Review factorisation for full marks.',
    graded_by: teachers.avery.profile.id
  },
  {
    assignment_id: assignments.quadraticWorksheet.id,
    student_id: students.maria.profile.id,
    score: 91.0,
    feedback: 'Clear working and accurate graphs.',
    graded_by: teachers.avery.profile.id
  },
  {
    assignment_id: assignments.labReflection.id,
    student_id: students.jordan.profile.id,
    score: 84.0,
    feedback: 'Solid understanding of core lab routines.',
    graded_by: teachers.morgan.profile.id
  },
  {
    assignment_id: assignments.persuasiveEssay.id,
    student_id: students.noah.profile.id,
    score: 88.0,
    feedback: 'Strong draft. Tighten evidence integration in paragraph two.',
    graded_by: teachers.priya.profile.id
  },
  {
    assignment_id: assignments.motionGraphs.id,
    student_id: students.sara.profile.id,
    score: 93.0,
    feedback: 'Excellent graph reading and interpretation.',
    graded_by: teachers.morgan.profile.id
  }
]) {
  await ensureRow(
    'grades',
    { assignment_id: grade.assignment_id, student_id: grade.student_id },
    grade
  );
}

for (const announcement of [
  {
    match: { title: 'Welcome to the MVP workspace' },
    payload: {
      title: 'Welcome to the MVP workspace',
      content: 'This announcement introduces the seeded admin, teacher, and student demo environment.',
      target_role: null,
      class_id: classes.grade9A.id,
      posted_by: admin.appUser.id
    }
  },
  {
    match: { title: 'Grade 9A Assessment Week' },
    payload: {
      title: 'Grade 9A Assessment Week',
      content: 'Grade 9A students should review the maths and science assessment schedule posted in class.',
      target_role: 'student',
      class_id: classes.grade9A.id,
      posted_by: admin.appUser.id
    }
  },
  {
    match: { title: 'Grade 10B Essay Milestone' },
    payload: {
      title: 'Grade 10B Essay Milestone',
      content: 'Grade 10B essay drafts are due this week. Peer review groups meet on Thursday.',
      target_role: 'student',
      class_id: classes.grade10B.id,
      posted_by: admin.appUser.id
    }
  }
]) {
  await ensureRow('announcements', announcement.match, announcement.payload);
}

for (const event of [
  {
    match: { title: 'Parent Orientation Night' },
    payload: {
      title: 'Parent Orientation Night',
      description: 'An onboarding session for families and students joining Grade 9A.',
      event_type: 'meeting',
      starts_at: '2026-04-05T17:30:00Z',
      ends_at: '2026-04-05T19:00:00Z',
      location: 'Main Hall',
      class_id: classes.grade9A.id,
      target_role: null,
      created_by: admin.appUser.id
    }
  },
  {
    match: { title: 'Grade 9A Science Lab Practical' },
    payload: {
      title: 'Grade 9A Science Lab Practical',
      description: 'Students rotate through microscope, measurement, and analysis stations.',
      event_type: 'exam',
      starts_at: '2026-04-09T08:00:00Z',
      ends_at: '2026-04-09T10:00:00Z',
      location: 'Science Lab 2',
      class_id: classes.grade9A.id,
      target_role: 'student',
      created_by: admin.appUser.id
    }
  },
  {
    match: { title: 'Grade 10B Essay Workshop' },
    payload: {
      title: 'Grade 10B Essay Workshop',
      description: 'Extended writing workshop focused on revision, feedback, and thesis clarity.',
      event_type: 'activity',
      starts_at: '2026-04-10T13:00:00Z',
      ends_at: '2026-04-10T15:00:00Z',
      location: 'Library Seminar Room',
      class_id: classes.grade10B.id,
      target_role: 'student',
      created_by: admin.appUser.id
    }
  },
  {
    match: { title: 'Teacher Planning Meeting' },
    payload: {
      title: 'Teacher Planning Meeting',
      description: 'Weekly planning check-in for homeroom staff and subject leads.',
      event_type: 'meeting',
      starts_at: '2026-04-08T15:30:00Z',
      ends_at: '2026-04-08T16:30:00Z',
      location: 'Conference Room',
      class_id: null,
      target_role: 'teacher',
      created_by: admin.appUser.id
    }
  }
]) {
  await ensureRow('calendar_events', event.match, event.payload);
}

const invoices = {
  oliviaTermOne: await ensureRow(
    'invoices',
    { user_id: parents.olivia.appUser.id, title: 'Term 1 Tuition - Jordan' },
    {
      user_id: parents.olivia.appUser.id,
      title: 'Term 1 Tuition - Jordan',
      description: 'Quarterly tuition invoice for Jordan Student',
      amount: 1250,
      status: 'paid',
      due_date: '2026-03-31'
    }
  ),
  oliviaActivities: await ensureRow(
    'invoices',
    { user_id: parents.olivia.appUser.id, title: 'Grade 9A Activities Fee - Maria' },
    {
      user_id: parents.olivia.appUser.id,
      title: 'Grade 9A Activities Fee - Maria',
      description: 'Activities and lab consumables fee',
      amount: 220,
      status: 'pending',
      due_date: '2026-04-20'
    }
  ),
  danielTermOne: await ensureRow(
    'invoices',
    { user_id: parents.daniel.appUser.id, title: 'Term 1 Tuition - Noah' },
    {
      user_id: parents.daniel.appUser.id,
      title: 'Term 1 Tuition - Noah',
      description: 'Quarterly tuition invoice for Noah Lee',
      amount: 1250,
      status: 'overdue',
      due_date: '2026-03-15'
    }
  )
};

await ensureRow(
  'payments',
  { invoice_id: invoices.oliviaTermOne.id, transaction_id: 'seed-trx-1001' },
  {
    invoice_id: invoices.oliviaTermOne.id,
    amount: 1250,
    payment_method: 'stripe',
    payment_date: '2026-03-29T09:15:00Z',
    status: 'completed',
    transaction_id: 'seed-trx-1001'
  }
);

for (const leave of [
  {
    user_id: parents.olivia.appUser.id,
    student_id: students.jordan.profile.id,
    start_date: '2026-04-14',
    end_date: '2026-04-15',
    reason: 'Family medical appointment and recovery day',
    doctor_note_url: 'https://example.com/notes/jordan-family-note',
    status: 'approved',
    reviewed_by: admin.appUser.id,
    reviewed_at: '2026-04-10T14:20:00Z'
  },
  {
    user_id: parents.daniel.appUser.id,
    student_id: students.noah.profile.id,
    start_date: '2026-04-18',
    end_date: '2026-04-18',
    reason: 'Official inter-school competition travel',
    doctor_note_url: null,
    status: 'pending',
    reviewed_by: null,
    reviewed_at: null
  }
]) {
  await ensureRow(
    'leave_requests',
    {
      user_id: leave.user_id,
      student_id: leave.student_id,
      start_date: leave.start_date,
      end_date: leave.end_date
    },
    leave
  );
}

const oliviaTeacherConversationId = await ensureDirectConversationBetween(parents.olivia.appUser.id, teachers.avery.appUser.id);
const danielAdminConversationId = await ensureDirectConversationBetween(parents.daniel.appUser.id, admin.appUser.id);

for (const message of [
  {
    conversation_id: oliviaTeacherConversationId,
    sender_id: parents.olivia.appUser.id,
    body: 'Hello Ms. Avery, could we review Jordan’s recent quiz feedback this week?',
    read_at: null,
    created_at: '2026-04-08T10:00:00Z'
  },
  {
    conversation_id: oliviaTeacherConversationId,
    sender_id: teachers.avery.appUser.id,
    body: 'Absolutely. I can meet after Thursday classes at 3:45 PM.',
    read_at: '2026-04-08T10:15:00Z',
    created_at: '2026-04-08T10:10:00Z'
  },
  {
    conversation_id: danielAdminConversationId,
    sender_id: parents.daniel.appUser.id,
    body: 'Good morning. I need help regarding an overdue tuition item for Noah.',
    read_at: null,
    created_at: '2026-04-09T08:30:00Z'
  }
]) {
  await ensureRow(
    'direct_messages',
    {
      conversation_id: message.conversation_id,
      sender_id: message.sender_id,
      body: message.body
    },
    message
  );
}

for (const notification of [
  {
    user_id: parents.olivia.appUser.id,
    title: 'Invoice due soon',
    message: 'Grade 9A Activities Fee is due on 2026-04-20.',
    type: 'billing',
    is_read: false,
    link: '/parent/financials'
  },
  {
    user_id: parents.daniel.appUser.id,
    title: 'Overdue invoice reminder',
    message: 'Term 1 Tuition - Noah is overdue. Please complete payment.',
    type: 'billing',
    is_read: false,
    link: '/parent/financials'
  },
  {
    user_id: students.jordan.appUser.id,
    title: 'New assignment posted',
    message: 'Your teacher posted Lab Safety Reflection.',
    type: 'academic',
    is_read: true,
    link: '/student/my-assignments'
  },
  {
    user_id: teachers.avery.appUser.id,
    title: 'Parent message received',
    message: 'Olivia Parent sent a new direct message.',
    type: 'message',
    is_read: false,
    link: '/messages'
  }
]) {
  await ensureRow(
    'notifications',
    {
      user_id: notification.user_id,
      title: notification.title,
      message: notification.message
    },
    notification
  );
}

const assets = {
  chromebook: await ensureRow(
    'assets',
    { serial_number: 'CB-9A-0001' },
    {
      name: 'Chromebook 14 - Lab Unit 01',
      asset_type: 'laptop',
      serial_number: 'CB-9A-0001',
      description: 'Student checkout device with charger and sleeve.',
      status: 'assigned',
      purchase_date: '2025-08-01'
    }
  ),
  microscopeKit: await ensureRow(
    'assets',
    { serial_number: 'SCI-KIT-010' },
    {
      name: 'Science Microscope Kit 10',
      asset_type: 'equipment',
      serial_number: 'SCI-KIT-010',
      description: 'Microscope set for Grade 9A practical labs.',
      status: 'maintenance',
      purchase_date: '2024-01-10'
    }
  ),
  libraryBook: await ensureRow(
    'assets',
    { serial_number: 'BK-PHY-101' },
    {
      name: 'Physics Fundamentals Volume 1',
      asset_type: 'book',
      serial_number: 'BK-PHY-101',
      description: 'Reference copy for Grade 10B physics.',
      status: 'available',
      purchase_date: '2023-09-05'
    }
  )
};

await ensureRow(
  'asset_assignments',
  {
    asset_id: assets.chromebook.id,
    user_id: students.jordan.appUser.id,
    assigned_date: '2026-04-01T07:45:00Z'
  },
  {
    asset_id: assets.chromebook.id,
    user_id: students.jordan.appUser.id,
    assigned_date: '2026-04-01T07:45:00Z',
    due_date: '2026-06-30T23:59:00Z',
    return_date: null,
    status: 'active',
    condition_on_checkout: 'Good',
    condition_on_return: null,
    assigned_by: admin.appUser.id
  }
);

const jordanReport = await ensureReportCard({
  studentId: students.jordan.profile.id,
  classId: classes.grade9A.id,
  termLabel: 'Term 1',
  academicYear: '2025-2026',
  payload: {
    status: 'published',
    overall_average: 87.5,
    attendance_rate: 83.33,
    teacher_comment: 'Strong understanding of algebra and steady engagement in science.',
    admin_comment: 'On track for the semester.',
    generated_by: admin.appUser.id,
    published_at: '2026-04-06T08:00:00Z'
  },
  entries: [
    {
      class_subject_id: classSubjects.grade9AMath.id,
      coursework_average: 89.5,
      quiz_average: 85.71,
      overall_score: 87.99,
      letter_grade: 'B',
      remarks: 'Strong performance'
    },
    {
      class_subject_id: classSubjects.grade9AScience.id,
      coursework_average: 84.0,
      quiz_average: null,
      overall_score: 84.0,
      letter_grade: 'B',
      remarks: 'Good scientific thinking'
    }
  ]
});

const mariaReport = await ensureReportCard({
  studentId: students.maria.profile.id,
  classId: classes.grade9A.id,
  termLabel: 'Term 1',
  academicYear: '2025-2026',
  payload: {
    status: 'published',
    overall_average: 91.5,
    attendance_rate: 66.67,
    teacher_comment: 'Excellent grasp of core Grade 9 concepts with confident class participation.',
    admin_comment: 'Very strong academic start.',
    generated_by: admin.appUser.id,
    published_at: '2026-04-06T08:00:00Z'
  },
  entries: [
    {
      class_subject_id: classSubjects.grade9AMath.id,
      coursework_average: 91.0,
      quiz_average: null,
      overall_score: 91.0,
      letter_grade: 'A',
      remarks: 'Excellent performance'
    },
    {
      class_subject_id: classSubjects.grade9AScience.id,
      coursework_average: null,
      quiz_average: 100.0,
      overall_score: 100.0,
      letter_grade: 'A',
      remarks: 'Outstanding quiz result'
    }
  ]
});

const noahReport = await ensureReportCard({
  studentId: students.noah.profile.id,
  classId: classes.grade10B.id,
  termLabel: 'Term 1',
  academicYear: '2025-2026',
  payload: {
    status: 'published',
    overall_average: 86.7,
    attendance_rate: 100,
    teacher_comment: 'Clear writing structure and reliable preparation for lessons.',
    admin_comment: 'Strong academic standing.',
    generated_by: admin.appUser.id,
    published_at: '2026-04-07T08:30:00Z'
  },
  entries: [
    {
      class_subject_id: classSubjects.grade10BEnglish.id,
      coursework_average: 88.0,
      quiz_average: 85.71,
      overall_score: 87.08,
      letter_grade: 'B',
      remarks: 'Strong performance'
    },
    {
      class_subject_id: classSubjects.grade10BPhysics.id,
      coursework_average: null,
      quiz_average: null,
      overall_score: 86.32,
      letter_grade: 'B',
      remarks: 'Steady progress'
    }
  ]
});

const saraReport = await ensureReportCard({
  studentId: students.sara.profile.id,
  classId: classes.grade10B.id,
  termLabel: 'Term 1',
  academicYear: '2025-2026',
  payload: {
    status: 'published',
    overall_average: 92.5,
    attendance_rate: 83.33,
    teacher_comment: 'High-quality analytical work and strong classroom focus.',
    admin_comment: 'Excellent progress this term.',
    generated_by: admin.appUser.id,
    published_at: '2026-04-07T08:30:00Z'
  },
  entries: [
    {
      class_subject_id: classSubjects.grade10BEnglish.id,
      coursework_average: null,
      quiz_average: null,
      overall_score: 91.0,
      letter_grade: 'A',
      remarks: 'Strong written communication'
    },
    {
      class_subject_id: classSubjects.grade10BPhysics.id,
      coursework_average: 93.0,
      quiz_average: 100.0,
      overall_score: 95.8,
      letter_grade: 'A',
      remarks: 'Excellent analytical performance'
    }
  ]
});

void jordanReport;
void mariaReport;
void noahReport;
void saraReport;

const discussions = {
  math: await ensureRow(
    'discussion_threads',
    { class_subject_id: classSubjects.grade9AMath.id, title: 'Week 1 Questions' },
    {
      class_subject_id: classSubjects.grade9AMath.id,
      title: 'Week 1 Questions',
      body: 'Use this thread for questions about quadratic graphs, assignments, and quiz prep.',
      created_by_user_id: teachers.avery.appUser.id,
      created_by_role: 'teacher',
      locked: false
    }
  ),
  science: await ensureRow(
    'discussion_threads',
    { class_subject_id: classSubjects.grade9AScience.id, title: 'Lab Prep Thread' },
    {
      class_subject_id: classSubjects.grade9AScience.id,
      title: 'Lab Prep Thread',
      body: 'Post questions about microscope safety, materials, and the practical checklist.',
      created_by_user_id: teachers.morgan.appUser.id,
      created_by_role: 'teacher',
      locked: false
    }
  ),
  english: await ensureRow(
    'discussion_threads',
    { class_subject_id: classSubjects.grade10BEnglish.id, title: 'Essay Draft Clinic' },
    {
      class_subject_id: classSubjects.grade10BEnglish.id,
      title: 'Essay Draft Clinic',
      body: 'Share questions about thesis statements, evidence, and revision strategy.',
      created_by_user_id: teachers.priya.appUser.id,
      created_by_role: 'teacher',
      locked: false
    }
  )
};

for (const message of [
  {
    thread_id: discussions.math.id,
    created_by_user_id: students.jordan.appUser.id,
    created_by_role: 'student',
    message: 'Can we review vertex form again in the next class?'
  },
  {
    thread_id: discussions.math.id,
    created_by_user_id: teachers.avery.appUser.id,
    created_by_role: 'teacher',
    message: 'Yes. I will add a worked example and a short practice starter.'
  },
  {
    thread_id: discussions.science.id,
    created_by_user_id: students.maria.appUser.id,
    created_by_role: 'student',
    message: 'Should we bring coloured pencils for the cell diagram section?'
  },
  {
    thread_id: discussions.science.id,
    created_by_user_id: teachers.morgan.appUser.id,
    created_by_role: 'teacher',
    message: 'Yes. Coloured labels will help with accuracy and readability.'
  },
  {
    thread_id: discussions.english.id,
    created_by_user_id: students.noah.appUser.id,
    created_by_role: 'student',
    message: 'Is it okay if my thesis mentions both school culture and cost?'
  },
  {
    thread_id: discussions.english.id,
    created_by_user_id: teachers.priya.appUser.id,
    created_by_role: 'teacher',
    message: 'Yes, if both reasons stay focused and you support each one clearly.'
  }
]) {
  await ensureRow(
    'discussion_messages',
    { thread_id: message.thread_id, created_by_user_id: message.created_by_user_id, message: message.message },
    message
  );
}

console.log('Seed complete.');
console.log('Admin: admin@school.local / Admin123!');
console.log('Teachers: teacher@school.local, science.teacher@school.local, english.teacher@school.local / Teacher123!');
console.log('Students: student@school.local, maria.garcia@school.local, noah.lee@school.local, sara.kim@school.local / Student123!');
console.log('Parents: parent@school.local, daniel.parent@school.local / Parent123!');
console.log('Dataset includes 2 classes, 4 students, 3 teachers, 2 parents, class links, scoped timetables, assignments, materials, quizzes, submissions, grades, report cards, calendar events, announcements, discussions, invoices, payments, direct messages, leave requests, notifications, and assets.');
