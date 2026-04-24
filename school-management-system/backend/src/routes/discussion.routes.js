import { Router } from 'express';
import { discussionController } from '../controllers/discussion.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { discussionMessageCreateRules, discussionThreadCreateRules, discussionThreadLockRules, entityIdRules } from '../validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), discussionController.list);
router.post('/', requireRole('admin', 'teacher', 'student'), discussionThreadCreateRules, discussionController.createThread);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), discussionController.getById);
router.post('/:id/messages', requireRole('admin', 'teacher', 'student'), discussionMessageCreateRules, discussionController.createMessage);
router.put('/:id/lock', requireRole('admin', 'teacher'), discussionThreadLockRules, discussionController.updateLock);

export default router;
