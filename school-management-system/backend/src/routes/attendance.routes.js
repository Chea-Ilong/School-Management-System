import { Router } from 'express';
import { attendanceController } from '../controllers/attendance.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { attendanceCreateRules, attendanceUpdateRules } from '../validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher'), attendanceController.list);
router.post('/', requireRole('teacher'), attendanceCreateRules, attendanceController.create);
router.put('/:id', requireRole('teacher', 'admin'), attendanceUpdateRules, attendanceController.update);

export default router;
