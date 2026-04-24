import { Router } from 'express';
import { invoiceController } from '../controllers/invoice.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { zodValidate } from '../middlewares/validate.middleware.js';
import { createInvoiceSchema } from '../validators/zod.validators.js';

const router = Router();

router.use(requireAuth);

// Admin routes
router.get('/admin', requireRole('admin'), invoiceController.adminList);
router.post('/admin', requireRole('admin'), zodValidate(createInvoiceSchema), invoiceController.create);
router.put('/admin/:id', requireRole('admin'), invoiceController.update);
router.delete('/admin/:id', requireRole('admin'), invoiceController.remove);

// Parent routes
router.get('/parent', requireRole('parent'), invoiceController.parentList);

// General auth routes
router.get('/', requireRole('admin', 'parent', 'student', 'teacher'), invoiceController.list);
router.get('/:id', requireRole('admin', 'parent', 'student', 'teacher'), invoiceController.getById);

export default router;

