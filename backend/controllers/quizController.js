import mongoose from "mongoose";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { z } from "zod";
import Document from "../models/Document.js";
import Quiz from "../models/Quiz.js";
import { getChatModel } from "../ai/gemini.js";
import { quizSchema } from "../ai/graph/state.js";

const MAX_DOCUMENT_CHARS = 25000;

const generateQuizSchema = z.object({
  documentId: z.string({ required_error: "documentId is required" }).trim().min(1),
  numQuestions: z.number().int().min(1).max(15).optional().default(5),
  difficulty: z.enum(["easy", "medium", "hard"]).optional().default("medium"),
  topic: z.string().trim().max(200).optional(),
});

const submitQuizSchema = z.object({
  answers: z.array(z.string()).min(1, "Answers array is required"),
});

/**
 * Strips correct answers and explanations when serving a quiz to be taken.
 */
const formatQuizForTaking = (quiz) => ({
  id: quiz._id,
  documentId: quiz.document,
  title: quiz.title,
  questionCount: quiz.questions.length,
  questions: quiz.questions.map((q, index) => ({
    index,
    question: q.question,
    options: q.options,
  })),
  attempts: quiz.attempts,
  createdAt: quiz.createdAt,
});

/**
 * POST /api/quizzes/generate
 * Generates a multiple-choice quiz from a user's uploaded document and saves it.
 */
export const createQuiz = async (req, res, next) => {
  try {
    const parsed = generateQuizSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid quiz request",
      });
    }

    const { documentId, numQuestions, difficulty, topic } = parsed.data;

    if (!mongoose.Types.ObjectId.isValid(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    const document = await Document.findOne({
      _id: documentId,
      user: req.user._id,
    }).select("+extractedText");

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    if (document.status !== "completed" || !document.extractedText) {
      return res.status(400).json({
        success: false,
        message: `Document is not ready for quiz generation (status: ${document.status})`,
      });
    }

    const quizGenerator = getChatModel(0.3).withStructuredOutput(quizSchema);
    const topicInstruction = topic ? `Focus specifically on: ${topic}.` : "";
    const difficultyInstruction = `Target difficulty level: ${difficulty.toUpperCase()}.`;

    const generated = await quizGenerator.invoke([
      new SystemMessage(
        [
          `You are StudyMate AI. Generate ${numQuestions} multiple-choice questions (MCQs) based ONLY on the provided document.`,
          difficultyInstruction,
          topicInstruction,
          "Each question must have exactly 4 options, a correctAnswer that matches one of the options verbatim, and a brief explanation.",
        ]
          .filter(Boolean)
          .join(" ")
      ),
      new HumanMessage(
        `Document Title: ${document.title}\n\nDocument Content:\n${document.extractedText.slice(
          0,
          MAX_DOCUMENT_CHARS
        )}`
      ),
    ]);

    const quiz = await Quiz.create({
      user: req.user._id,
      document: document._id,
      title: generated.title,
      questions: generated.questions,
    });

    return res.status(201).json({
      success: true,
      message: "Quiz generated successfully",
      quiz: formatQuizForTaking(quiz),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/quizzes
 * Lists quizzes owned by the authenticated user (optional ?documentId= filter).
 */
export const getQuizzes = async (req, res, next) => {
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

    const quizzes = await Quiz.find(filter).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: quizzes.length,
      quizzes: quizzes.map((quiz) => ({
        id: quiz._id,
        documentId: quiz.document,
        title: quiz.title,
        questionCount: quiz.questions.length,
        attemptsCount: quiz.attempts.length,
        latestScore:
          quiz.attempts.length > 0
            ? quiz.attempts[quiz.attempts.length - 1].percentage
            : null,
        createdAt: quiz.createdAt,
      })),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/quizzes/:id
 * Returns a single quiz owned by the authenticated user.
 */
export const getQuizById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz ID",
      });
    }

    const quiz = await Quiz.findOne({ _id: id, user: req.user._id });
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found",
      });
    }

    return res.status(200).json({
      success: true,
      quiz: formatQuizForTaking(quiz),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/quizzes/:id/submit
 * Grades submitted answers, saves the attempt, and returns detailed feedback.
 */
export const submitQuiz = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz ID",
      });
    }

    const parsed = submitQuizSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid submission",
      });
    }

    const quiz = await Quiz.findOne({ _id: id, user: req.user._id });
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found",
      });
    }

    const { answers } = parsed.data;
    const totalQuestions = quiz.questions.length;

    if (answers.length !== totalQuestions) {
      return res.status(400).json({
        success: false,
        message: `Expected ${totalQuestions} answers, but received ${answers.length}.`,
      });
    }

    let score = 0;
    const results = quiz.questions.map((q, index) => {
      const selectedAnswer = (answers[index] || "").trim();
      const isCorrect =
        selectedAnswer.toLowerCase() === q.correctAnswer.trim().toLowerCase();

      if (isCorrect) {
        score += 1;
      }

      return {
        index,
        question: q.question,
        selectedAnswer,
        correctAnswer: q.correctAnswer,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const percentage = Math.round((score / totalQuestions) * 100);

    quiz.attempts.push({
      answers,
      score,
      totalQuestions,
      percentage,
    });
    await quiz.save();

    return res.status(200).json({
      success: true,
      quizId: quiz._id,
      score,
      totalQuestions,
      percentage,
      results,
    });
  } catch (error) {
    return next(error);
  }
};
