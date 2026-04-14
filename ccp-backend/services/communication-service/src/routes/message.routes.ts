import { Router } from "express";
import { authMiddleware, apiKeyMiddleware } from "@ccp/shared";
import {
  sendMessage,
  sendBulkMessages,
  scheduleMessage,
  listMessages,
  getMessageById,
} from "../controllers/message.controller";

const router = Router();

router.post("/send", apiKeyMiddleware, sendMessage);
router.post("/bulk", apiKeyMiddleware, sendBulkMessages);
router.post("/schedule", apiKeyMiddleware, scheduleMessage);

router.get("/", authMiddleware, listMessages);
router.get("/:id", authMiddleware, getMessageById);

export { router as messageRoutes };
