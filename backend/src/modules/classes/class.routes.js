import { Router } from 'express';
import { classController } from './class.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { classCreateRules, classUpdateRules } from './class.validators.js';
import { entityIdRules } from '../../shared/validation/rules.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), classController.list);
router.post('/', requireRole('admin'), classCreateRules, classController.create);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), classController.getById);
router.put('/:id', requireRole('admin'), classUpdateRules, classController.update);
router.delete('/:id', requireRole('admin'), entityIdRules, classController.remove);

export default router;
