import { Router } from "express";
import { authMiddleware } from "@ccp/shared";
import { listChannels, configureChannel } from "../controllers/channel.controller";

const router = Router();

router.use(authMiddleware);

router.get("/", listChannels);
router.put("/configure", configureChannel);

export { router as channelRoutes };
