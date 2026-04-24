import { Router } from 'express';
import { quizBankQuestionController } from '../controllers/quizBankQuestion.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { quizBankQuestionCreateRules } from '../validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('teacher'), quizBankQuestionController.list);
router.post('/', requireRole('teacher'), quizBankQuestionCreateRules, quizBankQuestionController.create);

export default router;
