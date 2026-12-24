import { Router } from 'express';
import { quizAttemptController } from './quizAttempt.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { quizAttemptReviewRules } from './quiz.validators.js';
import { entityIdRules } from '../../shared/validation/rules.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), quizAttemptController.list);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), quizAttemptController.getById);
router.put('/:id/review', requireRole('teacher'), quizAttemptReviewRules, quizAttemptController.review);

export default router;
