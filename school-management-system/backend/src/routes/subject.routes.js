import { Router } from 'express';
import { subjectController } from '../controllers/subject.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { entityIdRules, subjectCreateRules, subjectUpdateRules } from '../validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), subjectController.list);
router.post('/', requireRole('admin'), subjectCreateRules, subjectController.create);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), subjectController.getById);
router.put('/:id', requireRole('admin'), subjectUpdateRules, subjectController.update);
router.delete('/:id', requireRole('admin'), entityIdRules, subjectController.remove);

export default router;
