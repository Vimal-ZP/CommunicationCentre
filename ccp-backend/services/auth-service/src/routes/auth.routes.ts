import { Router } from 'express';
import { authMiddleware } from '@ccp/shared';
import { AuthController } from '../controllers/auth.controller';

const router = Router();

router.post('/login', AuthController.login);
router.post('/callback', AuthController.callback);
router.post('/refresh', AuthController.refresh);
router.get('/me', authMiddleware as any, AuthController.me);

export default router;
