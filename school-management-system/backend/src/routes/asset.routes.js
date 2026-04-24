import { Router } from 'express';
import { assetController } from '../controllers/asset.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';

const router = Router();

router.use(requireAuth);
router.use(requireRole('admin'));

router.get('/', assetController.list);
router.post('/', assetController.create);
router.get('/:id', assetController.getById);
router.put('/:id', assetController.update);
router.delete('/:id', assetController.remove);
router.post('/:id/assign', assetController.assignAsset);

export default router;
