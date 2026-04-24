import { Router } from 'express';
import { materialController } from '../controllers/material.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { handleUploadError, uploadFiles } from '../middlewares/upload.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { entityIdRules, materialCreateRules } from '../validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), materialController.list);
router.post('/', requireRole('teacher'), uploadFiles, materialCreateRules, materialController.create, handleUploadError);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), materialController.getById);
router.delete('/:id', entityIdRules, requireRole('admin', 'teacher'), materialController.remove);

export default router;
