import { Router } from "express";
import {
  askDocumentQuestion,
  deleteDocument,
  getDocumentById,
  getDocuments,
  summarizeDocument,
  uploadDocument,
} from "../controllers/documentController.js";
import { protect } from "../middleware/authMiddleware.js";
import { uploadSinglePdf } from "../middleware/uploadMiddleware.js";

const router = Router();

// All document routes require authentication
router.use(protect);

router.post("/", uploadSinglePdf, uploadDocument);
router.get("/", getDocuments);
router.get("/:id", getDocumentById);
router.delete("/:id", deleteDocument);
router.post("/:id/ask", askDocumentQuestion);
router.post("/:id/summary", summarizeDocument);

export default router;
