import { Router } from 'express';
import { assignmentController } from './assignment.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { assignmentCreateRules, assignmentUpdateRules } from './assignment.validators.js';
import { entityIdRules } from '../../shared/validation/rules.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), assignmentController.list);
router.post('/', requireRole('teacher'), assignmentCreateRules, assignmentController.create);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), assignmentController.getById);
router.put('/:id', requireRole('teacher', 'admin'), assignmentUpdateRules, assignmentController.update);
router.delete('/:id', requireRole('teacher', 'admin'), entityIdRules, assignmentController.remove);

export default router;
