import { Router } from 'express';
import { notificationController } from '../controllers/notification.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'parent', 'student', 'teacher'), notificationController.list);
router.post('/', requireRole('admin'), notificationController.create);
router.put('/read-all', requireRole('admin', 'parent', 'student', 'teacher'), notificationController.readAll);
router.get('/:id', requireRole('admin', 'parent', 'student', 'teacher'), notificationController.getById);
router.put('/:id', requireRole('admin', 'parent', 'student', 'teacher'), notificationController.update);
router.delete('/:id', requireRole('admin', 'parent', 'student', 'teacher'), notificationController.remove);

export default router;
