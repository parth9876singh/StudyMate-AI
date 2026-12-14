import { StringOutputParser } from "@langchain/core/output_parsers";
import { RunnablePassthrough } from "@langchain/core/runnables";
import { getChatModel } from "../gemini.js";
import { ragPromptTemplate } from "../prompts/ragPrompt.js";
import { getDocumentRetriever } from "../vectorStore.js";

/**
 * Formats retrieved LangChain Document chunks into numbered context blocks.
 */
const formatDocsForContext = (docs) => {
  return docs
    .map(
      (doc, index) =>
        `[Source ${index + 1} | Page ${doc.metadata.pageNumber}]\n${doc.pageContent}`
    )
    .join("\n\n---\n\n");
};

/**
 * Builds an LCEL RAG chain that retrieves relevant Document chunks,
 * formats them into the prompt template, and generates a string answer.
 */
export const createRagChain = ({ userId, documentId, topK = 5 }) => {
  const retriever = getDocumentRetriever({ userId, documentId, k: topK });
  const answerChain = ragPromptTemplate
    .pipe(getChatModel(0.2))
    .pipe(new StringOutputParser());

  return RunnablePassthrough.assign({
    docs: (input) => retriever.invoke(input.question),
  }).assign({
    answer: async (input) => {
      if (!input.docs || input.docs.length === 0) {
        return "I could not find relevant information in this document to answer your question.";
      }

      return answerChain.invoke({
        context: formatDocsForContext(input.docs),
        question: input.question,
      });
    },
  });
};

/**
 * Answers a user's question about a document using the LCEL RAG chain
 * and returns the answer with source citations and page numbers.
 */
export const answerQuestionFromDocument = async ({
  question,
  userId,
  documentId,
  topK = 5,
}) => {
  const ragChain = createRagChain({ userId, documentId, topK });
  const result = await ragChain.invoke({ question });

  const citations = (result.docs || []).map((doc) => ({
    documentId: doc.metadata.documentId,
    documentTitle: doc.metadata.documentTitle,
    pageNumber: doc.metadata.pageNumber,
    chunkIndex: doc.metadata.chunkIndex,
    snippet:
      doc.pageContent.length > 220
        ? `${doc.pageContent.slice(0, 220)}...`
        : doc.pageContent,
  }));

  return {
    answer: (result.answer || "").trim(),
    citations,
  };
};
