// One entry per feature module. Add a line here when a module gains an *.openapi.js file.
import core from './core.openapi.js';
import analytics from '../../modules/analytics/analytics.openapi.js';
import announcement from '../../modules/announcements/announcement.openapi.js';
import asset from '../../modules/assets/asset.openapi.js';
import assignment from '../../modules/assignments/assignment.openapi.js';
import attendance from '../../modules/attendance/attendance.openapi.js';
import auditLog from '../../modules/audit-logs/auditLog.openapi.js';
import auth from '../../modules/auth/auth.openapi.js';
import billing from '../../modules/billing/billing.openapi.js';
import calendarEvent from '../../modules/calendar-events/calendarEvent.openapi.js';
import classSubject from '../../modules/class-subjects/classSubject.openapi.js';
import classes from '../../modules/classes/class.openapi.js';
import discussion from '../../modules/discussions/discussion.openapi.js';
import enrollment from '../../modules/enrollments/enrollment.openapi.js';
import grade from '../../modules/grades/grade.openapi.js';
import leaveRequest from '../../modules/leave-requests/leaveRequest.openapi.js';
import material from '../../modules/materials/material.openapi.js';
import messaging from '../../modules/messaging/messaging.openapi.js';
import notification from '../../modules/notifications/notification.openapi.js';
import parent from '../../modules/parents/parent.openapi.js';
import quiz from '../../modules/quizzes/quiz.openapi.js';
import reportCard from '../../modules/report-cards/reportCard.openapi.js';
import student from '../../modules/students/student.openapi.js';
import subject from '../../modules/subjects/subject.openapi.js';
import submission from '../../modules/submissions/submission.openapi.js';
import teacher from '../../modules/teachers/teacher.openapi.js';
import timetableEntry from '../../modules/timetable/timetableEntry.openapi.js';
import user from '../../modules/users/user.openapi.js';

const moduleDocs = [
  core,
  analytics,
  announcement,
  asset,
  assignment,
  attendance,
  auditLog,
  auth,
  billing,
  calendarEvent,
  classSubject,
  classes,
  discussion,
  enrollment,
  grade,
  leaveRequest,
  material,
  messaging,
  notification,
  parent,
  quiz,
  reportCard,
  student,
  subject,
  submission,
  teacher,
  timetableEntry,
  user
];

export const mergeDocs = (section) => Object.assign({}, ...moduleDocs.map((docs) => docs[section]));
