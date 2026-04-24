import { Router } from 'express';
import { authController } from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { zodValidate } from '../middlewares/validate.middleware.js';
import { loginSchema } from '../validators/zod.validators.js';

const router = Router();

router.post('/login', zodValidate(loginSchema), authController.login);
router.post('/logout', authController.logout);
router.get('/me', requireAuth, authController.me);
router.put('/profile', requireAuth, authController.updateProfile);

export default router;
