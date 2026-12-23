import { Router } from 'express';
import { submissionController } from './submission.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { handleUploadError, uploadFiles } from '../../shared/middlewares/upload.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { entityIdRules, submissionSaveRules } from '../../shared/validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), submissionController.list);
router.post('/', requireRole('student'), uploadFiles, submissionSaveRules, submissionController.save, handleUploadError);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), submissionController.getById);

export default router;
