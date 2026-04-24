import { Router } from 'express';
import { classController } from '../controllers/class.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { classCreateRules, classUpdateRules, entityIdRules } from '../validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), classController.list);
router.post('/', requireRole('admin'), classCreateRules, classController.create);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), classController.getById);
router.put('/:id', requireRole('admin'), classUpdateRules, classController.update);
router.delete('/:id', requireRole('admin'), entityIdRules, classController.remove);

export default router;
