import { Router } from 'express';
import { attendanceController } from './attendance.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { attendanceCreateRules, attendanceUpdateRules } from '../../shared/validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher'), attendanceController.list);
router.post('/', requireRole('teacher'), attendanceCreateRules, attendanceController.create);
router.put('/:id', requireRole('teacher', 'admin'), attendanceUpdateRules, attendanceController.update);

export default router;
