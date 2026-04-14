import { Router } from 'express';
import { authMiddleware } from '@ccp/shared';
import { TenantController } from '../controllers/tenant.controller';

const router = Router();

router.use(authMiddleware as any);

router.post('/', TenantController.create);
router.get('/', TenantController.list);
router.get('/:id', TenantController.getById);
router.put('/:id', TenantController.update);
router.delete('/:id', TenantController.delete);

export default router;
