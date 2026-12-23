import { Router } from 'express';
import { quizController } from './quiz.controller.js';
import { quizAttemptController } from './quizAttempt.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { quizCreateRules, quizSubmitRules } from './quiz.validators.js';
import { entityIdRules } from '../../shared/validation/rules.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), quizController.list);
router.post('/', requireRole('teacher'), quizCreateRules, quizController.create);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), quizController.getById);
router.post('/:id/attempts', entityIdRules, requireRole('student'), quizSubmitRules, quizAttemptController.submit);

export default router;
