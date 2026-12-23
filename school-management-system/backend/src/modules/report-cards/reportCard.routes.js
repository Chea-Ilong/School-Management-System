import { Router } from 'express';
import { reportCardController } from './reportCard.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { reportCardGenerateRules, reportCardPublishRules } from './reportCard.validators.js';
import { entityIdRules, studentTranscriptRules } from '../../shared/validation/rules.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('admin', 'teacher', 'student'), reportCardController.list);
router.post('/', requireRole('admin'), reportCardGenerateRules, reportCardController.generate);
router.get('/transcript/:studentId', studentTranscriptRules, requireRole('admin', 'teacher', 'student'), reportCardController.transcript);
router.get('/:id', entityIdRules, requireRole('admin', 'teacher', 'student'), reportCardController.getById);
router.put('/:id/publish', requireRole('admin'), reportCardPublishRules, reportCardController.publish);

export default router;
