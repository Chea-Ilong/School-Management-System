import { Router } from 'express';
import { authController } from './auth.controller.js';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { authLoginRules } from '../../shared/validators/index.js';

const router = Router();

router.post('/login', authLoginRules, authController.login);
router.post('/logout', authController.logout);
router.get('/me', requireAuth, authController.me);
router.put('/profile', requireAuth, authController.updateProfile);

export default router;
