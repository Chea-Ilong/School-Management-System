import { Router } from 'express';
import { userController } from './user.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { userCreateRules, userUpdateRules } from './user.validators.js';
import { entityIdRules } from '../../shared/validation/rules.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/', userController.list);
router.post('/', userCreateRules, userController.create);
router.get('/:id', entityIdRules, userController.getById);
router.put('/:id', userUpdateRules, userController.update);
router.delete('/:id', entityIdRules, userController.remove);

export default router;
