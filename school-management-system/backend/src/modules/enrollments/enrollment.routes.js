import { Router } from 'express';
import { enrollmentController } from './enrollment.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { enrollmentCreateRules, entityIdRules } from '../../shared/validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), enrollmentController.list);
router.post('/', requireRole('admin'), enrollmentCreateRules, enrollmentController.create);
router.delete('/:id', requireRole('admin'), entityIdRules, enrollmentController.remove);

export default router;
