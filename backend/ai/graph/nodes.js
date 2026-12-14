import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatPromptTemplate, MessagesPlaceholder } from "@langchain/core/prompts";
import Document from "../../models/Document.js";
import { getChatModel } from "../gemini.js";
import { getDocumentRetriever } from "../vectorStore.js";
import {
  intentSchema,
  quizSchema,
  validatedResponseSchema,
} from "./state.js";

const MAX_DOCUMENT_CHARS = 25000;

const formatDocsForContext = (docs) => {
  return docs
    .map(
      (doc, index) =>
        `[Source ${index + 1} | Page ${doc.metadata.pageNumber}]\n${doc.pageContent}`
    )
    .join("\n\n---\n\n");
};

const loadDocumentText = async ({ documentId, userId }) => {
  const doc = await Document.findOne({ _id: documentId, user: userId }).select(
    "+extractedText"
  );

  if (!doc || !doc.extractedText) {
    throw new Error("Document text is unavailable for processing.");
  }

  return doc.extractedText.slice(0, MAX_DOCUMENT_CHARS);
};

/**
 * Classifies the user's message into qa, summary, quiz, or general.
 */
export const classifyIntent = async (state) => {
  const classifier = getChatModel(0).withStructuredOutput(intentSchema);

  const result = await classifier.invoke([
    new SystemMessage(
      [
        "Classify the user's request for StudyMate AI into exactly one intent:",
        "- 'summary': user asks for a summary, overview, TL;DR, or key takeaways of the document.",
        "- 'quiz': user asks for MCQs, a quiz, practice questions, or a test on the document.",
        "- 'general': greeting, thanks, or casual conversation not asking about document content.",
        "- 'qa': any specific question or explanation request about the document's content.",
      ].join("\n")
    ),
    new HumanMessage(state.userInput),
  ]);

  return { intent: result.intent };
};

/**
 * Retrieves relevant document chunks from MongoDB Atlas Vector Search.
 */
export const retrieveContext = async (state) => {
  const retriever = getDocumentRetriever({
    userId: state.userId,
    documentId: state.documentId,
    k: 5,
  });

  const docs = await retriever.invoke(state.userInput);
  return { retrievedDocs: docs };
};

/**
 * Generates a grounded answer using retrieved chunks and conversation history.
 */
export const generateQaAnswer = async (state) => {
  const docs = state.retrievedDocs || [];

  if (docs.length === 0) {
    return {
      answer:
        "I could not find relevant information in this document to answer your question.",
      citations: [],
      quiz: null,
    };
  }

  const prompt = ChatPromptTemplate.fromMessages([
    [
      "system",
      [
        "You are StudyMate AI, an intelligent document learning assistant.",
        "Answer the student's question using ONLY the provided document excerpts.",
        "If the answer is not present in the excerpts, clearly state that the document does not contain enough information.",
        "Reference page numbers (e.g., Page 3) when explaining your answer.",
      ].join(" "),
    ],
    new MessagesPlaceholder("history"),
    [
      "human",
      "Document Excerpts:\n{context}\n\nQuestion: {question}",
    ],
  ]);

  const chain = prompt.pipe(getChatModel(0.2)).pipe(new StringOutputParser());
  const history = (state.messages || []).slice(0, -1).slice(-6);

  const answer = await chain.invoke({
    history,
    context: formatDocsForContext(docs),
    question: state.userInput,
  });

  const citations = docs.map((doc) => ({
    documentId: String(doc.metadata.documentId),
    documentTitle: String(doc.metadata.documentTitle),
    pageNumber: Number(doc.metadata.pageNumber),
    chunkIndex: Number(doc.metadata.chunkIndex),
    snippet:
      doc.pageContent.length > 220
        ? `${doc.pageContent.slice(0, 220)}...`
        : doc.pageContent,
  }));

  return {
    answer: answer.trim(),
    citations,
    quiz: null,
  };
};

/**
 * Generates a structured study summary of the document.
 */
export const generateSummary = async (state) => {
  const documentText = await loadDocumentText({
    documentId: state.documentId,
    userId: state.userId,
  });

  const prompt = ChatPromptTemplate.fromMessages([
    [
      "system",
      [
        "You are StudyMate AI. Create a clear, well-structured study summary of the provided document.",
        "Include: 1) Brief Overview, 2) Key Concepts, and 3) Important Takeaways.",
      ].join(" "),
    ],
    [
      "human",
      "User request: {question}\n\nDocument Content:\n{documentText}",
    ],
  ]);

  const chain = prompt.pipe(getChatModel(0.2)).pipe(new StringOutputParser());
  const answer = await chain.invoke({
    question: state.userInput,
    documentText,
  });

  return {
    answer: answer.trim(),
    citations: [],
    quiz: null,
  };
};

/**
 * Generates structured multiple-choice quiz questions from the document.
 */
export const generateQuiz = async (state) => {
  const documentText = await loadDocumentText({
    documentId: state.documentId,
    userId: state.userId,
  });

  const quizGenerator = getChatModel(0.3).withStructuredOutput(quizSchema);

  const quiz = await quizGenerator.invoke([
    new SystemMessage(
      [
        "You are StudyMate AI. Generate 5 multiple-choice questions (MCQs) based ONLY on the provided document.",
        "Each question must have exactly 4 options, a correctAnswer matching one of the options, and a brief explanation.",
      ].join(" ")
    ),
    new HumanMessage(
      `User request: ${state.userInput}\n\nDocument Content:\n${documentText}`
    ),
  ]);

  return {
    answer: `Generated a ${quiz.questions.length}-question quiz: "${quiz.title}".`,
    quiz,
    citations: [],
  };
};

/**
 * Handles greetings or general study conversation while preserving history.
 */
export const generateGeneralReply = async (state) => {
  const prompt = ChatPromptTemplate.fromMessages([
    [
      "system",
      "You are StudyMate AI, a friendly and concise AI study assistant. Help the student or invite them to ask questions, request a summary, or generate a quiz from their uploaded document.",
    ],
    new MessagesPlaceholder("history"),
    ["human", "{question}"],
  ]);

  const chain = prompt.pipe(getChatModel(0.4)).pipe(new StringOutputParser());
  const history = (state.messages || []).slice(0, -1).slice(-6);

  const answer = await chain.invoke({
    history,
    question: state.userInput,
  });

  return {
    answer: answer.trim(),
    citations: [],
    quiz: null,
  };
};

/**
 * Validates the final workflow payload and appends the AI response to conversation memory.
 */
export const formatAndValidate = async (state) => {
  const validated = validatedResponseSchema.parse({
    intent: state.intent || "qa",
    answer: (state.answer || "").trim() || "No response generated.",
    quiz: state.quiz || null,
    citations: state.citations || [],
  });

  return {
    intent: validated.intent,
    answer: validated.answer,
    quiz: validated.quiz,
    citations: validated.citations,
    messages: [new AIMessage(validated.answer)],
  };
};
