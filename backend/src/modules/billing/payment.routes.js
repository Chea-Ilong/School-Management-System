import { Router } from 'express';
import { paymentController } from './payment.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';

const router = Router();

router.use(requireAuth);

// Admin routes
router.get('/admin', requireRole('admin'), paymentController.adminList);
router.post('/admin', requireRole('admin'), paymentController.create);
router.put('/admin/:id', requireRole('admin'), paymentController.update);
router.delete('/admin/:id', requireRole('admin'), paymentController.remove);

// Parent routes
router.get('/parent', requireRole('parent'), paymentController.parentList);

// General auth routes
router.get('/', requireRole('admin', 'parent', 'student', 'teacher'), paymentController.list);
router.post('/', requireRole('admin', 'parent', 'student', 'teacher'), paymentController.create);
router.get('/:id', requireRole('admin', 'parent', 'student', 'teacher'), paymentController.getById);

export default router;

