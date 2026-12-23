import { Router } from 'express';
import { invoiceController } from './invoice.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { invoiceCreateRules } from '../../shared/validators/index.js';

const router = Router();

router.use(requireAuth);

// Admin routes
router.get('/admin', requireRole('admin'), invoiceController.adminList);
router.post('/admin', requireRole('admin'), invoiceCreateRules, invoiceController.create);
router.put('/admin/:id', requireRole('admin'), invoiceController.update);
router.delete('/admin/:id', requireRole('admin'), invoiceController.remove);

// Parent routes
router.get('/parent', requireRole('parent'), invoiceController.parentList);

// General auth routes
router.get('/', requireRole('admin', 'parent', 'student', 'teacher'), invoiceController.list);
router.get('/:id', requireRole('admin', 'parent', 'student', 'teacher'), invoiceController.getById);

export default router;
