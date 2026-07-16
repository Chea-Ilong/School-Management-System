import { Router } from 'express';
import { userController } from '../controllers/user.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { entityIdRules, userCreateRules, userUpdateRules } from '../validators/index.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/', userController.list);
router.post('/', userCreateRules, userController.create);
router.get('/:id', entityIdRules, userController.getById);
router.put('/:id', userUpdateRules, userController.update);
router.delete('/:id', entityIdRules, userController.remove);

export default router;
