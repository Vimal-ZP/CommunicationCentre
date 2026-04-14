import { Router } from "express";
import { authMiddleware } from "@ccp/shared";
import {
  createTemplate,
  listTemplates,
  getTemplateById,
  updateTemplate,
  archiveTemplate,
  createVersion,
  listVersions,
  approveVersion,
  activateTemplate,
} from "../controllers/template.controller";

const router = Router();

router.use(authMiddleware);

router.post("/", createTemplate);
router.get("/", listTemplates);
router.get("/:id", getTemplateById);
router.put("/:id", updateTemplate);
router.delete("/:id", archiveTemplate);

router.post("/:id/versions", createVersion);
router.get("/:id/versions", listVersions);
router.post("/:id/approve", approveVersion);
router.post("/:id/activate", activateTemplate);

export { router as templateRoutes };
