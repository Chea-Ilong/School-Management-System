import { Router } from 'express';
import { gradeController } from './grade.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { gradeCreateRules, gradeUpdateRules } from '../../shared/validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher'), gradeController.list);
router.post('/', requireRole('teacher'), gradeCreateRules, gradeController.create);
router.put('/:id', requireRole('teacher', 'admin'), gradeUpdateRules, gradeController.update);

export default router;
