import { Router } from 'express';
import { authMiddleware } from '@ccp/shared';
import { ApplicationController } from '../controllers/application.controller';

const router = Router();

router.use(authMiddleware as any);

router.post('/', ApplicationController.create);
router.get('/', ApplicationController.list);
router.get('/:id', ApplicationController.getById);
router.put('/:id', ApplicationController.update);
router.delete('/:id', ApplicationController.delete);
router.post('/:id/regenerate-key', ApplicationController.regenerateKey);

export default router;
