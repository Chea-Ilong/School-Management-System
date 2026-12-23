import { Router } from 'express';
import { studentController } from './student.controller.js';
import { attendanceController } from '../attendance/attendance.controller.js';
import { gradeController } from '../grades/grade.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { studentCreateRules, studentUpdateRules } from './student.validators.js';
import { entityIdRules } from '../../shared/validation/rules.js';

const router = Router();

router.use(requireAuth);

router.get('/:id/attendance', entityIdRules, requireRole('admin', 'teacher', 'student'), attendanceController.getByStudentId);
router.get('/:id/grades', entityIdRules, requireRole('admin', 'teacher', 'student'), gradeController.getByStudentId);

router.get('/', requireRole('admin', 'teacher'), studentController.list);
router.post('/', requireRole('admin'), studentCreateRules, studentController.create);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), studentController.getById);
router.put('/:id', requireRole('admin'), studentUpdateRules, studentController.update);
router.delete('/:id', requireRole('admin'), entityIdRules, studentController.remove);

export default router;
