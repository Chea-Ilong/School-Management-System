import { Router } from 'express';
import { leaveRequestController } from '../controllers/leaveRequest.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { zodValidate } from '../middlewares/validate.middleware.js';
import { createLeaveRequestSchema } from '../validators/zod.validators.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'parent', 'student', 'teacher'), leaveRequestController.list);
router.post('/', requireRole('admin', 'parent', 'student', 'teacher'), zodValidate(createLeaveRequestSchema), leaveRequestController.create);
router.get('/:id', requireRole('admin', 'parent', 'student', 'teacher'), leaveRequestController.getById);
router.put('/:id', requireRole('admin'), leaveRequestController.update);
router.delete('/:id', requireRole('admin', 'parent', 'student', 'teacher'), leaveRequestController.remove);

export default router;
