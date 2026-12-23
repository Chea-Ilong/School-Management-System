import { Router } from 'express';
import { timetableEntryController } from './timetableEntry.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { timetableEntryCreateRules, timetableEntryUpdateRules } from './timetableEntry.validators.js';
import { entityIdRules } from '../../shared/validation/rules.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), timetableEntryController.list);
router.post('/', requireRole('admin'), timetableEntryCreateRules, timetableEntryController.create);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), timetableEntryController.getById);
router.put('/:id', requireRole('admin'), timetableEntryUpdateRules, timetableEntryController.update);
router.delete('/:id', requireRole('admin'), entityIdRules, timetableEntryController.remove);

export default router;
