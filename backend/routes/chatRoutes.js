import { Router } from "express";
import {
  chatWithDocument,
  deleteConversation,
  getConversationByThreadId,
  getConversations,
} from "../controllers/chatController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect);

router.post("/", chatWithDocument);
router.get("/", getConversations);
router.get("/:threadId", getConversationByThreadId);
router.delete("/:threadId", deleteConversation);

export default router;
