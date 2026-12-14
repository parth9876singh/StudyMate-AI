import mongoose from "mongoose";
import { z } from "zod";
import Document from "../models/Document.js";
import Quiz from "../models/Quiz.js";
import Conversation from "../models/Conversation.js";
import { extractTextFromPdf } from "../services/pdfService.js";
import { cleanText, createChunksFromPages } from "../ai/rag/textProcessor.js";
import { answerQuestionFromDocument } from "../ai/rag/ragService.js";
import { generateSummary } from "../ai/graph/nodes.js";
import {
  deleteDocumentChunks,
  storeDocumentChunks,
} from "../ai/vectorStore.js";

const askQuestionSchema = z.object({
  question: z
    .string({ required_error: "Question is required" })
    .trim()
    .min(2, "Question must be at least 2 characters")
    .max(2000, "Question cannot exceed 2000 characters"),
});

/**
 * Formats a document into a clean metadata response without large text blobs.
 */
const formatDocumentResponse = (doc) => ({
  id: doc._id,
  title: doc.title,
  originalFileName: doc.originalFileName,
  fileSize: doc.fileSize,
  mimeType: doc.mimeType,
  totalPages: doc.totalPages,
  chunkCount: doc.chunkCount,
  status: doc.status,
  errorMessage: doc.errorMessage,
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});

/**
 * POST /api/documents
 * Uploads a PDF, extracts its text and page metadata, and tracks processing status.
 */
export const uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PDF file under the 'file' field.",
      });
    }

    const rawTitle =
      typeof req.body?.title === "string" && req.body.title.trim()
        ? req.body.title.trim()
        : req.file.originalname.replace(/\.pdf$/i, "");

    const document = await Document.create({
      user: req.user._id,
      title: rawTitle,
      originalFileName: req.file.originalname,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      status: "processing",
    });

    try {
      const { text, totalPages, pages } = await extractTextFromPdf(req.file.buffer);
      const chunks = await createChunksFromPages({
        pages,
        documentId: document._id,
        userId: req.user._id,
        documentTitle: document.title,
      });

      const storedCount = await storeDocumentChunks(chunks);

      document.extractedText = cleanText(text);
      document.totalPages = totalPages;
      document.pages = pages;
      document.chunkCount = storedCount;
      document.status = "completed";
      await document.save();

      return res.status(201).json({
        success: true,
        message: "Document uploaded, chunked, and indexed successfully",
        document: formatDocumentResponse(document),
      });
    } catch (parseError) {
      document.status = "failed";
      document.errorMessage = parseError.message || "Failed to extract PDF text";
      await document.save();

      return res.status(parseError.statusCode || 422).json({
        success: false,
        message: document.errorMessage,
        document: formatDocumentResponse(document),
      });
    }
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/documents
 * Lists all documents owned by the authenticated user.
 */
export const getDocuments = async (req, res, next) => {
  try {
    const documents = await Document.find({ user: req.user._id }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: documents.length,
      documents: documents.map(formatDocumentResponse),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/documents/:id
 * Returns details for a single document owned by the authenticated user.
 * Pass ?includeText=true to include extracted text.
 */
export const getDocumentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    const includeText = req.query.includeText === "true";
    const query = Document.findOne({ _id: id, user: req.user._id });

    if (includeText) {
      query.select("+extractedText");
    }

    const document = await query;

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    const responseData = formatDocumentResponse(document);
    if (includeText) {
      responseData.extractedText = document.extractedText;
    }

    return res.status(200).json({
      success: true,
      document: responseData,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/documents/:id
 * Deletes a document owned by the authenticated user.
 */
export const deleteDocument = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    const document = await Document.findOneAndDelete({
      _id: id,
      user: req.user._id,
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    await deleteDocumentChunks(document._id);
    await Promise.all([
      Quiz.deleteMany({ document: document._id }),
      Conversation.deleteMany({ document: document._id }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Document and its vector chunks deleted successfully",
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/documents/:id/ask
 * Answers a question about a specific document using RAG and returns citations.
 */
export const askDocumentQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    const parsed = askQuestionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid question",
      });
    }

    const document = await Document.findOne({ _id: id, user: req.user._id });
    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    if (document.status !== "completed") {
      return res.status(400).json({
        success: false,
        message: `Document is not ready for Q&A (current status: ${document.status})`,
      });
    }

    const { answer, citations } = await answerQuestionFromDocument({
      question: parsed.data.question,
      userId: req.user._id,
      documentId: document._id,
    });

    return res.status(200).json({
      success: true,
      question: parsed.data.question,
      answer,
      citations,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/documents/:id/summary
 * Generates (or returns cached) study summary for a specific document.
 * Pass ?refresh=true to force regeneration.
 */
export const summarizeDocument = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    const document = await Document.findOne({ _id: id, user: req.user._id });
    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    if (document.status !== "completed") {
      return res.status(400).json({
        success: false,
        message: `Document is not ready for summarization (current status: ${document.status})`,
      });
    }

    const summaryLength = ["brief", "standard", "detailed"].includes(
      req.body?.length
    )
      ? req.body.length
      : "standard";

    if (
      document.summary &&
      req.query.refresh !== "true" &&
      summaryLength === "standard"
    ) {
      return res.status(200).json({
        success: true,
        documentId: document._id,
        summary: document.summary,
        cached: true,
      });
    }

    const lengthInstructions = {
      brief:
        "Provide a concise, high-level brief summary in 3-5 bullet points plus key concepts.",
      standard:
        "Provide a balanced, structured study summary with Brief Overview, Key Concepts, and Important Takeaways.",
      detailed:
        "Provide a comprehensive, in-depth study guide with Detailed Overview, Key Concepts, Important Takeaways, and Definitions.",
    };

    const { answer } = await generateSummary({
      documentId: document._id,
      userId: req.user._id,
      userInput: lengthInstructions[summaryLength],
    });

    document.summary = answer;
    await document.save();

    return res.status(200).json({
      success: true,
      documentId: document._id,
      summary: document.summary,
      cached: false,
    });
  } catch (error) {
    return next(error);
  }
};
