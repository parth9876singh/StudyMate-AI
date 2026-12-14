import { Router } from "express";
import {
  createQuiz,
  getQuizById,
  getQuizzes,
  submitQuiz,
} from "../controllers/quizController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect);

router.post("/generate", createQuiz);
router.get("/", getQuizzes);
router.get("/:id", getQuizById);
router.post("/:id/submit", submitQuiz);

export default router;
