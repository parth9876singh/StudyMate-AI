import mongoose from "mongoose";
import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { v4 as uuidv4 } from "uuid";
import { z } from "zod";
import Conversation from "../models/Conversation.js";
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

const toLangChainMessages = (messages = []) => {
  return messages.slice(-10).map((msg) => {
    return msg.role === "user"
      ? new HumanMessage(msg.content)
      : new AIMessage(msg.content);
  });
};

/**
 * POST /api/chat
 * Routes a message through LangGraph, maintains chat memory, and persists history.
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

    let conversation = null;
    if (threadId) {
      conversation = await Conversation.findOne({
        threadId,
        user: req.user._id,
        document: document._id,
      });

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation thread not found for this document",
        });
      }
    } else {
      conversation = new Conversation({
        user: req.user._id,
        document: document._id,
        threadId: uuidv4(),
        title: message.slice(0, 60),
        messages: [],
      });
    }

    const historyMessages = toLangChainMessages(conversation.messages);

    const result = await runStudyMateWorkflow({
      userId: req.user._id,
      documentId: document._id,
      message,
      threadId: conversation.threadId,
      historyMessages,
    });

    conversation.messages.push(
      { role: "user", content: message },
      {
        role: "assistant",
        content: result.answer,
        intent: result.intent,
        citations: result.citations || [],
      }
    );
    await conversation.save();

    return res.status(200).json({
      success: true,
      threadId: conversation.threadId,
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/chat
 * Lists conversation threads owned by the authenticated user.
 */
export const getConversations = async (req, res, next) => {
  try {
    const filter = { user: req.user._id };

    if (req.query.documentId) {
      if (!mongoose.Types.ObjectId.isValid(req.query.documentId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid documentId query parameter",
        });
      }
      filter.document = req.query.documentId;
    }

    const conversations = await Conversation.find(filter).sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      count: conversations.length,
      conversations: conversations.map((conv) => ({
        threadId: conv.threadId,
        documentId: conv.document,
        title: conv.title,
        messageCount: conv.messages.length,
        updatedAt: conv.updatedAt,
      })),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/chat/:threadId
 * Returns the full message history for a specific conversation thread.
 */
export const getConversationByThreadId = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({
      threadId: req.params.threadId,
      user: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    return res.status(200).json({
      success: true,
      conversation: {
        threadId: conversation.threadId,
        documentId: conversation.document,
        title: conversation.title,
        messages: conversation.messages,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/chat/:threadId
 * Deletes a conversation thread owned by the authenticated user.
 */
export const deleteConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOneAndDelete({
      threadId: req.params.threadId,
      user: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Conversation deleted successfully",
    });
  } catch (error) {
    return next(error);
  }
};
