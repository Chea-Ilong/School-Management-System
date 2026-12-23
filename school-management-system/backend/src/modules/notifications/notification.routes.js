import { Router } from 'express';
import { notificationController } from './notification.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'parent', 'student', 'teacher'), notificationController.list);
router.post('/', requireRole('admin'), notificationController.create);
router.put('/read-all', requireRole('admin', 'parent', 'student', 'teacher'), notificationController.readAll);
router.get('/:id', requireRole('admin', 'parent', 'student', 'teacher'), notificationController.getById);
router.put('/:id', requireRole('admin', 'parent', 'student', 'teacher'), notificationController.update);
router.delete('/:id', requireRole('admin', 'parent', 'student', 'teacher'), notificationController.remove);

export default router;
