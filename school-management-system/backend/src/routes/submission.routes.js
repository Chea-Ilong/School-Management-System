import { Router } from 'express';
import { submissionController } from '../controllers/submission.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { handleUploadError, uploadFiles } from '../middlewares/upload.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { entityIdRules, submissionSaveRules } from '../validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), submissionController.list);
router.post('/', requireRole('student'), uploadFiles, submissionSaveRules, submissionController.save, handleUploadError);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), submissionController.getById);

export default router;
