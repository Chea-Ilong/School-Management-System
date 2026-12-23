import { Router } from 'express';
import { discussionController } from './discussion.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { discussionMessageCreateRules, discussionThreadCreateRules, discussionThreadLockRules } from './discussion.validators.js';
import { entityIdRules } from '../../shared/validation/rules.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), discussionController.list);
router.post('/', requireRole('admin', 'teacher', 'student'), discussionThreadCreateRules, discussionController.createThread);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), discussionController.getById);
router.post('/:id/messages', requireRole('admin', 'teacher', 'student'), discussionMessageCreateRules, discussionController.createMessage);
router.put('/:id/lock', requireRole('admin', 'teacher'), discussionThreadLockRules, discussionController.updateLock);

export default router;
