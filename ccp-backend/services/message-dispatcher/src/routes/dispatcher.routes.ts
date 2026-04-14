import { Router } from 'express';
import { authMiddleware } from '@ccp/shared';
import { getQueueStatus, drainChannel } from '../controllers/dispatcher.controller';

export const dispatcherRoutes = Router();

dispatcherRoutes.use(authMiddleware);

dispatcherRoutes.get('/status', getQueueStatus);
dispatcherRoutes.post('/drain/:channel', drainChannel);
