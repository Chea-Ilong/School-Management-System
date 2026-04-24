import { Router } from 'express';
import { quizController } from '../controllers/quiz.controller.js';
import { quizAttemptController } from '../controllers/quizAttempt.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { entityIdRules, quizCreateRules, quizSubmitRules } from '../validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), quizController.list);
router.post('/', requireRole('teacher'), quizCreateRules, quizController.create);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), quizController.getById);
router.post('/:id/attempts', entityIdRules, requireRole('student'), quizSubmitRules, quizAttemptController.submit);

export default router;
