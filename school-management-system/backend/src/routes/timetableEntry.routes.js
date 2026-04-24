import { Router } from 'express';
import { timetableEntryController } from '../controllers/timetableEntry.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { entityIdRules, timetableEntryCreateRules, timetableEntryUpdateRules } from '../validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), timetableEntryController.list);
router.post('/', requireRole('admin'), timetableEntryCreateRules, timetableEntryController.create);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), timetableEntryController.getById);
router.put('/:id', requireRole('admin'), timetableEntryUpdateRules, timetableEntryController.update);
router.delete('/:id', requireRole('admin'), entityIdRules, timetableEntryController.remove);

export default router;
