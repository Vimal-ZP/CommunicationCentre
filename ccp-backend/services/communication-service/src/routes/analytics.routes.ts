import { Router } from "express";
import { authMiddleware } from "@ccp/shared";
import {
  getMessageSummary,
  getChannelBreakdown,
  getProviderPerformance,
  getMessageVolume,
} from "../controllers/analytics.controller";

const router = Router();

router.use(authMiddleware);

router.get("/summary", getMessageSummary);
router.get("/channels", getChannelBreakdown);
router.get("/providers", getProviderPerformance);
router.get("/volume", getMessageVolume);

export { router as analyticsRoutes };
