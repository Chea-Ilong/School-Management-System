import { Router } from 'express';
import { materialController } from './material.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { handleUploadError, uploadFiles } from '../../shared/middlewares/upload.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { materialCreateRules } from './material.validators.js';
import { entityIdRules } from '../../shared/validation/rules.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), materialController.list);
router.post('/', requireRole('teacher'), uploadFiles, materialCreateRules, materialController.create, handleUploadError);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), materialController.getById);
router.delete('/:id', entityIdRules, requireRole('admin', 'teacher'), materialController.remove);

export default router;
