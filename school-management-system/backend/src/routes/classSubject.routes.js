import { Router } from 'express';
import { classSubjectController } from '../controllers/classSubject.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { classSubjectCreateRules, classSubjectUpdateRules, entityIdRules } from '../validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), classSubjectController.list);
router.post('/', requireRole('admin'), classSubjectCreateRules, classSubjectController.create);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), classSubjectController.getById);
router.put('/:id', requireRole('admin'), classSubjectUpdateRules, classSubjectController.update);
router.delete('/:id', requireRole('admin'), entityIdRules, classSubjectController.remove);

export default router;
