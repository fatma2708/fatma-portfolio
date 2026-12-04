import { Router } from "express";
import type { ChatController } from "../controllers/chat.controller.js";
import type { HealthController } from "../controllers/health.controller.js";
import type { AppConfig } from "../types/config.js";
import { chatRoutes } from "./chat.routes.js";
import { healthRoutes } from "./health.routes.js";
import { notesRoutes } from "./notes.routes.js";
import type { NotesService } from "../services/notes.service.js";

export function apiRoutes(
  config: AppConfig,
  chatController: ChatController,
  healthController: HealthController,
  notes: NotesService
): Router {
  const router = Router();
  router.use(chatRoutes(chatController, config));
  router.use(notesRoutes(notes, config));
  router.use(healthRoutes(healthController));
  return router;
}
