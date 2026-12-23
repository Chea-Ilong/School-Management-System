import { Router } from 'express';
import { analyticsController } from './analytics.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';

const router = Router();
router.use(requireAuth);
router.use(requireRole('admin', 'teacher'));

router.get('/attendance-trends', analyticsController.getAttendanceTrends);
router.get('/grade-distributions', analyticsController.getGradeDistributions);
// Revenue has no class dimension to scope by, so it is admin-only rather than
// inheriting the router-level admin+teacher gate.
router.get('/monthly-revenue', requireRole('admin'), analyticsController.getMonthlyRevenue);
router.get('/enrollment-trends', analyticsController.getEnrollmentTrends);
router.get('/assignment-completion', analyticsController.getAssignmentCompletion);
router.get('/quiz-performance', analyticsController.getQuizPerformance);
router.get('/top-performing-students', analyticsController.getTopPerformingStudents);
router.get('/attendance-summary', analyticsController.getAttendanceSummary);

export default router;