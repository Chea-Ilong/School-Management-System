import { Router } from 'express';
import { userController } from '../controllers/user.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { entityIdRules, userCreateRules, userUpdateRules } from '../validators/index.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/', userController.list);
router.post('/', requireRole('admin'), userCreateRules, userController.create);
router.get('/:id', requireRole('admin'), entityIdRules, userController.getById);
router.put('/:id', requireRole('admin'), userUpdateRules, userController.update);
router.delete('/:id', requireRole('admin'), entityIdRules, userController.remove);

export default router;
