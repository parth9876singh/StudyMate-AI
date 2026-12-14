import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";
import { z } from "zod";
import Document from "../models/Document.js";
import { runStudyMateWorkflow } from "../ai/graph/studyMateGraph.js";

const chatRequestSchema = z.object({
  documentId: z.string({ required_error: "documentId is required" }).trim().min(1),
  message: z
    .string({ required_error: "message is required" })
    .trim()
    .min(1, "Message cannot be empty")
    .max(2000, "Message cannot exceed 2000 characters"),
  threadId: z.string().trim().min(1).optional(),
});

/**
 * POST /api/chat
 * Routes a user message through the StudyMate AI LangGraph workflow
 * while maintaining conversation context via threadId.
 */
export const chatWithDocument = async (req, res, next) => {
  try {
    const parsed = chatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid chat request",
      });
    }

    const { documentId, message, threadId } = parsed.data;

    if (!mongoose.Types.ObjectId.isValid(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    const document = await Document.findOne({
      _id: documentId,
      user: req.user._id,
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    if (document.status !== "completed") {
      return res.status(400).json({
        success: false,
        message: `Document is not ready yet (current status: ${document.status})`,
      });
    }

    const activeThreadId = threadId || uuidv4();

    const result = await runStudyMateWorkflow({
      userId: req.user._id,
      documentId: document._id,
      message,
      threadId: activeThreadId,
    });

    return res.status(200).json({
      success: true,
      threadId: activeThreadId,
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};
