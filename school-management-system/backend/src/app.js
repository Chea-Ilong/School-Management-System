import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { env } from './shared/config/env.js';
import authRoutes from './modules/auth/auth.routes.js';
import userRoutes from './modules/users/user.routes.js';
import studentRoutes from './modules/students/student.routes.js';
import teacherRoutes from './modules/teachers/teacher.routes.js';
import classRoutes from './modules/classes/class.routes.js';
import subjectRoutes from './modules/subjects/subject.routes.js';
import classSubjectRoutes from './modules/class-subjects/classSubject.routes.js';
import enrollmentRoutes from './modules/enrollments/enrollment.routes.js';
import attendanceRoutes from './modules/attendance/attendance.routes.js';
import assignmentRoutes from './modules/assignments/assignment.routes.js';
import gradeRoutes from './modules/grades/grade.routes.js';
import announcementRoutes from './modules/announcements/announcement.routes.js';
import materialRoutes from './modules/materials/material.routes.js';
import submissionRoutes from './modules/submissions/submission.routes.js';
import quizRoutes from './modules/quizzes/quiz.routes.js';
import quizAttemptRoutes from './modules/quizzes/quizAttempt.routes.js';
import quizBankQuestionRoutes from './modules/quizzes/quizBankQuestion.routes.js';
import timetableEntryRoutes from './modules/timetable/timetableEntry.routes.js';
import calendarEventRoutes from './modules/calendar-events/calendarEvent.routes.js';
import reportCardRoutes from './modules/report-cards/reportCard.routes.js';
import discussionRoutes from './modules/discussions/discussion.routes.js';
import parentRoutes from './modules/parents/parent.routes.js';
import invoiceRoutes from './modules/billing/invoice.routes.js';
import paymentRoutes from './modules/billing/payment.routes.js';
import directMessageRoutes from './modules/messaging/directMessage.routes.js';
import leaveRequestRoutes from './modules/leave-requests/leaveRequest.routes.js';
import notificationRoutes from './modules/notifications/notification.routes.js';
import analyticsRoutes from './modules/analytics/analytics.routes.js';
import assetRoutes from './modules/assets/asset.routes.js';
import auditLogRoutes from './modules/audit-logs/auditLog.routes.js';
import { responseCache } from './shared/middlewares/responseCache.middleware.js';
import { auditMiddleware } from './shared/middlewares/audit.middleware.js';
import { generateOpenApiSpec } from './shared/docs/openapi.js';
import { errorHandler, notFound } from './shared/middlewares/error.middleware.js';

const app = express();

if (env.trustProxy) {
  app.set('trust proxy', 1);
}

// Keyed on IP alone. The limiters run before requireAuth, so the only identity
// available here is an unverified bearer token: keying on its `sub` let a caller
// mint a fresh uuid per request and bypass the limit entirely (and let them pin
// requests to a victim's id to exhaust that victim's bucket).
const getRateLimitIdentity = (req) => `ip:${ipKeyGenerator(req.ip)}`;

app.use(
  cors({
    origin: env.clientUrl,
    credentials: true
  })
);
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json({ limit: '1mb' }));
app.use(auditMiddleware);
app.use(responseCache({ ttlMs: env.responseCacheTtlMs, maxEntries: env.responseCacheMaxEntries }));

app.get('/api/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});

const defaultLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitDefaultMax,
  keyGenerator: getRateLimitIdentity,
  message: 'Too many requests from this IP, please try again after 15 minutes',
  standardHeaders: true,
  legacyHeaders: false,
});

const strictLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitStrictMax,
  keyGenerator: getRateLimitIdentity,
  message: 'Too many strict requests from this IP, please try again after 15 minutes',
  standardHeaders: true,
  legacyHeaders: false,
});

const messagingLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitMessagingMax,
  keyGenerator: getRateLimitIdentity,
  message: 'Too many message requests from this IP, please try again after 15 minutes',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', defaultLimiter);

app.use('/api/auth/login', strictLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/class-subjects', classSubjectRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/grades', gradeRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/materials', materialRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/quiz-attempts', quizAttemptRoutes);
app.use('/api/quiz-bank', quizBankQuestionRoutes);
app.use('/api/timetable', timetableEntryRoutes);
app.use('/api/calendar-events', calendarEventRoutes);
app.use('/api/report-cards', reportCardRoutes);
app.use('/api/discussions', discussionRoutes);
app.use('/api/parents', parentRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/payments', strictLimiter, paymentRoutes);
app.use('/api/direct-messages', messagingLimiter, directMessageRoutes);
app.use('/api/leave-requests', leaveRequestRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/audit-logs', auditLogRoutes);

app.get('/api/openapi.json', (req, res) => {
  const spec = generateOpenApiSpec(app);
  res.json(spec);
});

app.use(
  '/api/docs',
  swaggerUi.serve,
  swaggerUi.setup(null, {
    swaggerOptions: {
      url: '/api/openapi.json',
      // Keeping the bearer token in localStorage is a dev convenience only. On a
      // deployed host /api/docs is public, so a persisted admin JWT would outlive
      // the tab and be readable by anything else on the origin.
      persistAuthorization: env.nodeEnv !== 'production',
      displayRequestDuration: true,
      docExpansion: 'none',
      filter: true,
      tryItOutEnabled: true
    },
    customCss: `
      .swagger-ui .body-param,
      .swagger-ui .body-param__text,
      .swagger-ui .body-param textarea {
        background-color: #2b3031 !important;
        color: #f0f1f1 !important;
      }

      .swagger-ui .body-param__text::placeholder,
      .swagger-ui .body-param textarea::placeholder {
        color: #a9b1b3 !important;
      }
    `,
    customSiteTitle: 'School Management API Development Docs'
  })
);

app.use(notFound);
app.use(errorHandler);

export default app;
