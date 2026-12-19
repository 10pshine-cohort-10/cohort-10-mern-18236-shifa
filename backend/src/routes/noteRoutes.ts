import { Router } from "express";
import {
  createNoteHandler,
  deleteNoteHandler,
  listNotesHandler,
  updateNoteHandler,
} from "../controllers/noteController";
import { authenticate } from "../middleware/authMiddleware";
import { notesRateLimiter } from "../middleware/rateLimiter";

const noteRouter: Router = Router();

noteRouter.use(authenticate, notesRateLimiter);

noteRouter.post("/", createNoteHandler);
noteRouter.get("/", listNotesHandler);
noteRouter.put("/:id", updateNoteHandler);
noteRouter.delete("/:id", deleteNoteHandler);

export default noteRouter;