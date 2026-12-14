import {
  ChatGoogleGenerativeAI,
  GoogleGenerativeAIEmbeddings,
} from "@langchain/google-genai";

const getGoogleApiKey = () => {
  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    const error = new Error("GOOGLE_API_KEY is not configured in environment variables.");
    error.statusCode = 500;
    throw error;
  }
  return apiKey;
};

/**
 * Returns a configured Google Gemini embeddings instance.
 */
export const getEmbeddings = () => {
  return new GoogleGenerativeAIEmbeddings({
    apiKey: getGoogleApiKey(),
    model: process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001",
  });
};

/**
 * Returns a configured Google Gemini chat model instance.
 */
export const getChatModel = (temperature = 0.2) => {
  return new ChatGoogleGenerativeAI({
    apiKey: getGoogleApiKey(),
    model: process.env.GEMINI_CHAT_MODEL || "gemini-3.5-flash-lite",
    temperature,
  });
};
