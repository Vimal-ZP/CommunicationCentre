import { Router } from "express";
import { authMiddleware } from "@ccp/shared";
import {
  createProvider,
  listProviders,
  getProviderById,
  updateProvider,
  deactivateProvider,
} from "../controllers/provider.controller";

const router = Router();

router.use(authMiddleware);

router.post("/", createProvider);
router.get("/", listProviders);
router.get("/:id", getProviderById);
router.put("/:id", updateProvider);
router.delete("/:id", deactivateProvider);

export { router as providerRoutes };
