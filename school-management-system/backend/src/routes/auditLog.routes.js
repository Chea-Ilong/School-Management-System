import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { auditLogController } from '../controllers/auditLog.controller.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));
router.get('/', auditLogController.list);

export default router;
