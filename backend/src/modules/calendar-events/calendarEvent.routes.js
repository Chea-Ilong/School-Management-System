import { Router } from 'express';
import { calendarEventController } from './calendarEvent.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { calendarEventCreateRules, calendarEventUpdateRules } from './calendarEvent.validators.js';
import { entityIdRules } from '../../shared/validation/rules.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), calendarEventController.list);
router.post('/', requireRole('admin'), calendarEventCreateRules, calendarEventController.create);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), calendarEventController.getById);
router.put('/:id', requireRole('admin'), calendarEventUpdateRules, calendarEventController.update);
router.delete('/:id', requireRole('admin'), entityIdRules, calendarEventController.remove);

export default router;
