import { Router } from 'express';
import { quizBankQuestionController } from './quizBankQuestion.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { quizBankQuestionCreateRules } from '../../shared/validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('teacher'), quizBankQuestionController.list);
router.post('/', requireRole('teacher'), quizBankQuestionCreateRules, quizBankQuestionController.create);

export default router;
