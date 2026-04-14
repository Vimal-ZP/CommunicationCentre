import { Router } from "express";
import { authMiddleware } from "@ccp/shared";
import { listRetryItems, retryMessage } from "../controllers/retry.controller";

const router = Router();

router.use(authMiddleware);

router.get("/", listRetryItems);
router.post("/:id/retry", retryMessage);

export { router as retryRoutes };
