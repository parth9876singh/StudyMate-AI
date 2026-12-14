import { Router } from "express";
import { chatWithDocument } from "../controllers/chatController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect);
router.post("/", chatWithDocument);

export default router;
