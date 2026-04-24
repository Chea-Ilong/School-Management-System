import { Router } from 'express';
import { announcementController } from '../controllers/announcement.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { announcementCreateRules, announcementUpdateRules, entityIdRules } from '../validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), announcementController.list);
router.post('/', requireRole('admin'), announcementCreateRules, announcementController.create);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), announcementController.getById);
router.put('/:id', requireRole('admin'), announcementUpdateRules, announcementController.update);
router.delete('/:id', requireRole('admin'), entityIdRules, announcementController.remove);

export default router;
