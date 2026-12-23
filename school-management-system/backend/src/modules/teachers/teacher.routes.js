import { Router } from 'express';
import { teacherController } from './teacher.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { entityIdRules, teacherCreateRules, teacherUpdateRules } from '../../shared/validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin'), teacherController.list);
router.post('/', requireRole('admin'), teacherCreateRules, teacherController.create);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher'), teacherController.getById);
router.put('/:id', requireRole('admin'), teacherUpdateRules, teacherController.update);
router.delete('/:id', requireRole('admin'), entityIdRules, teacherController.remove);

export default router;
