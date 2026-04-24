import { Router } from 'express';
import { analyticsController } from '../controllers/analytics.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';

const router = Router();
router.use(requireAuth);
router.use(requireRole('admin', 'teacher'));

router.get('/attendance-trends', analyticsController.getAttendanceTrends);
router.get('/grade-distributions', analyticsController.getGradeDistributions);
router.get('/monthly-revenue', analyticsController.getMonthlyRevenue);
router.get('/enrollment-trends', analyticsController.getEnrollmentTrends);
router.get('/assignment-completion', analyticsController.getAssignmentCompletion);
router.get('/quiz-performance', analyticsController.getQuizPerformance);
router.get('/top-performing-students', analyticsController.getTopPerformingStudents);
router.get('/attendance-summary', analyticsController.getAttendanceSummary);

export default router;