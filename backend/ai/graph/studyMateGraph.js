import { END, MemorySaver, START, StateGraph } from "@langchain/langgraph";
import { HumanMessage } from "@langchain/core/messages";
import { StudyMateState } from "./state.js";
import {
  classifyIntent,
  formatAndValidate,
  generateGeneralReply,
  generateQuiz,
  generateSummary,
  generateQaAnswer,
  retrieveContext,
} from "./nodes.js";

const routeByIntent = (state) => {
  switch (state.intent) {
    case "summary":
      return "generateSummary";
    case "quiz":
      return "generateQuiz";
    case "general":
      return "generateGeneralReply";
    case "qa":
    default:
      return "retrieveContext";
  }
};

const workflow = new StateGraph(StudyMateState)
  .addNode("classifyIntent", classifyIntent)
  .addNode("retrieveContext", retrieveContext)
  .addNode("generateQaAnswer", generateQaAnswer)
  .addNode("generateSummary", generateSummary)
  .addNode("generateQuiz", generateQuiz)
  .addNode("generateGeneralReply", generateGeneralReply)
  .addNode("formatAndValidate", formatAndValidate)
  .addEdge(START, "classifyIntent")
  .addConditionalEdges("classifyIntent", routeByIntent, {
    retrieveContext: "retrieveContext",
    generateSummary: "generateSummary",
    generateQuiz: "generateQuiz",
    generateGeneralReply: "generateGeneralReply",
  })
  .addEdge("retrieveContext", "generateQaAnswer")
  .addEdge("generateQaAnswer", "formatAndValidate")
  .addEdge("generateSummary", "formatAndValidate")
  .addEdge("generateQuiz", "formatAndValidate")
  .addEdge("generateGeneralReply", "formatAndValidate")
  .addEdge("formatAndValidate", END);

const checkpointer = new MemorySaver();

export const studyMateGraph = workflow.compile({ checkpointer });

/**
 * Runs the StudyMate AI LangGraph workflow for a user message on a document,
 * preserving conversation context by threadId.
 */
export const runStudyMateWorkflow = async ({
  userId,
  documentId,
  message,
  threadId,
  historyMessages = [],
}) => {
  const scopedThreadId = `${String(userId)}:${String(documentId)}:${threadId}`;
  const config = { configurable: { thread_id: scopedThreadId } };

  // Hydrate MemorySaver from persisted DB history if this thread isn't in memory yet
  const existingState = await studyMateGraph.getState(config);
  const hasMemory = (existingState?.values?.messages?.length || 0) > 0;
  const inputMessages = hasMemory
    ? [new HumanMessage(message)]
    : [...historyMessages, new HumanMessage(message)];

  const result = await studyMateGraph.invoke(
    {
      userId: String(userId),
      documentId: String(documentId),
      userInput: message,
      messages: inputMessages,
    },
    config
  );

  return {
    intent: result.intent,
    answer: result.answer,
    quiz: result.quiz,
    citations: result.citations,
  };
};
