import { Router } from "express";
import { createRateLimiter } from "../middleware/rate-limit.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { NoteSchema, type NoteInput } from "../schemas/note.schema.js";
import type { NotesService } from "../services/notes.service.js";
import type { AppConfig } from "../types/config.js";
import { asyncHandler } from "../utils/http.js";

export function notesRoutes(notes: NotesService, config: AppConfig): Router {
  const router = Router();
  // Much stricter than chat: 5 notes per IP every 10 minutes.
  const limiter = createRateLimiter({ ...config, rateLimitMax: 5, rateLimitWindowMs: 10 * 60_000 });

  router.post(
    "/notes",
    limiter,
    validate(NoteSchema),
    asyncHandler(async (req, res) => {
      await notes.submit(req.body as NoteInput);
      res.json({ status: "ok" });
    })
  );

  return router;
}
