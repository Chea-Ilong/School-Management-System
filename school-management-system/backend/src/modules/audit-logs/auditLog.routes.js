import { Router } from 'express';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { auditLogController } from './auditLog.controller.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));
router.get('/', auditLogController.list);

export default router;
