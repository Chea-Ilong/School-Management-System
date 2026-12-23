import { Router } from 'express';
import { leaveRequestController } from './leaveRequest.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { leaveRequestCreateRules } from '../../shared/validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'parent', 'student', 'teacher'), leaveRequestController.list);
router.post('/', requireRole('admin', 'parent', 'student', 'teacher'), leaveRequestCreateRules, leaveRequestController.create);
router.get('/:id', requireRole('admin', 'parent', 'student', 'teacher'), leaveRequestController.getById);
router.put('/:id', requireRole('admin'), leaveRequestController.update);
router.delete('/:id', requireRole('admin', 'parent', 'student', 'teacher'), leaveRequestController.remove);

export default router;
