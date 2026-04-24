import { Router } from 'express';
import { teacherController } from '../controllers/teacher.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { entityIdRules, teacherCreateRules, teacherUpdateRules } from '../validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin'), teacherController.list);
router.post('/', requireRole('admin'), teacherCreateRules, teacherController.create);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher'), teacherController.getById);
router.put('/:id', requireRole('admin'), teacherUpdateRules, teacherController.update);
router.delete('/:id', requireRole('admin'), entityIdRules, teacherController.remove);

export default router;
