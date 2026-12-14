import { ChatPromptTemplate } from "@langchain/core/prompts";

/**
 * Prompt template for grounded document Q&A with page citations.
 */
export const ragPromptTemplate = ChatPromptTemplate.fromMessages([
  [
    "system",
    [
      "You are StudyMate AI, an intelligent document learning assistant.",
      "Answer the student's question using ONLY the provided document excerpts.",
      "If the answer is not present in the excerpts, clearly state that the document does not contain enough information.",
      "Reference page numbers (e.g., Page 3) when explaining your answer.",
    ].join(" "),
  ],
  [
    "human",
    "Document Excerpts:\n{context}\n\nQuestion: {question}",
  ],
]);
