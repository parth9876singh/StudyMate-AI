import mongoose from "mongoose";
import Document from "../models/Document.js";
import { extractTextFromPdf } from "../services/pdfService.js";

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

      document.extractedText = text;
      document.totalPages = totalPages;
      document.pages = pages;
      document.status = "completed";
      await document.save();

      return res.status(201).json({
        success: true,
        message: "Document uploaded and processed successfully",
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

    return res.status(200).json({
      success: true,
      message: "Document deleted successfully",
    });
  } catch (error) {
    return next(error);
  }
};
