import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import studentRoutes from './routes/student.routes.js';
import teacherRoutes from './routes/teacher.routes.js';
import classRoutes from './routes/class.routes.js';
import subjectRoutes from './routes/subject.routes.js';
import classSubjectRoutes from './routes/classSubject.routes.js';
import enrollmentRoutes from './routes/enrollment.routes.js';
import attendanceRoutes from './routes/attendance.routes.js';
import assignmentRoutes from './routes/assignment.routes.js';
import gradeRoutes from './routes/grade.routes.js';
import announcementRoutes from './routes/announcement.routes.js';
import materialRoutes from './routes/material.routes.js';
import submissionRoutes from './routes/submission.routes.js';
import quizRoutes from './routes/quiz.routes.js';
import quizAttemptRoutes from './routes/quizAttempt.routes.js';
import quizBankQuestionRoutes from './routes/quizBankQuestion.routes.js';
import timetableEntryRoutes from './routes/timetableEntry.routes.js';
import calendarEventRoutes from './routes/calendarEvent.routes.js';
import reportCardRoutes from './routes/reportCard.routes.js';
import discussionRoutes from './routes/discussion.routes.js';
import parentRoutes from './routes/parent.routes.js';
import invoiceRoutes from './routes/invoice.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import directMessageRoutes from './routes/directMessage.routes.js';
import leaveRequestRoutes from './routes/leaveRequest.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';
import assetRoutes from './routes/asset.routes.js';
import auditLogRoutes from './routes/auditLog.routes.js';
import { responseCache } from './middlewares/responseCache.middleware.js';
import { auditMiddleware } from './middlewares/audit.middleware.js';
import { generateOpenApiSpec } from './docs/openapi.js';
import { errorHandler, notFound } from './middlewares/error.middleware.js';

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
