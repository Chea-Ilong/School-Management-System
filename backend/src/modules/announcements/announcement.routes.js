import { Router } from 'express';
import { announcementController } from './announcement.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { announcementCreateRules, announcementUpdateRules } from './announcement.validators.js';
import { entityIdRules } from '../../shared/validation/rules.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), announcementController.list);
router.post('/', requireRole('admin'), announcementCreateRules, announcementController.create);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), announcementController.getById);
router.put('/:id', requireRole('admin'), announcementUpdateRules, announcementController.update);
router.delete('/:id', requireRole('admin'), entityIdRules, announcementController.remove);

export default router;
