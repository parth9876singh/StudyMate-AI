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
}) => {
  const scopedThreadId = `${String(userId)}:${String(documentId)}:${threadId}`;

  const result = await studyMateGraph.invoke(
    {
      userId: String(userId),
      documentId: String(documentId),
      userInput: message,
      messages: [new HumanMessage(message)],
    },
    {
      configurable: {
        thread_id: scopedThreadId,
      },
    }
  );

  return {
    intent: result.intent,
    answer: result.answer,
    quiz: result.quiz,
    citations: result.citations,
  };
};
