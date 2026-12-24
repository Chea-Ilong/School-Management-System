import { Router } from 'express';
import { directMessageController } from './directMessage.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';

const router = Router();

router.use(requireAuth);
router.get('/contacts', requireRole('admin', 'parent', 'student', 'teacher'), directMessageController.contacts);
router.get('/thread/:userId', requireRole('admin', 'parent', 'student', 'teacher'), directMessageController.thread);
router.get('/', requireRole('admin', 'parent', 'student', 'teacher'), directMessageController.list);
router.post('/', requireRole('admin', 'parent', 'student', 'teacher'), directMessageController.create);
router.get('/:id', requireRole('admin', 'parent', 'student', 'teacher'), directMessageController.getById);
router.put('/:id', requireRole('admin', 'parent', 'student', 'teacher'), directMessageController.update);
router.delete('/:id', requireRole('admin', 'parent', 'student', 'teacher'), directMessageController.remove);

export default router;
