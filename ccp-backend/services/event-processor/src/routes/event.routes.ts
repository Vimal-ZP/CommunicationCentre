import { Router } from 'express';
import { apiKeyMiddleware, authMiddleware } from '@ccp/shared';
import {
  publishEvent,
  createMapping,
  listMappings,
  getMapping,
  updateMapping,
  deactivateMapping,
} from '../controllers/event.controller';

export const eventRoutes = Router();

eventRoutes.post('/publish', apiKeyMiddleware, publishEvent);

eventRoutes.post('/mappings', authMiddleware, createMapping);
eventRoutes.get('/mappings', authMiddleware, listMappings);
eventRoutes.get('/mappings/:id', authMiddleware, getMapping);
eventRoutes.put('/mappings/:id', authMiddleware, updateMapping);
eventRoutes.delete('/mappings/:id', authMiddleware, deactivateMapping);
