import mongoose from "mongoose";
import { MongoDBAtlasVectorSearch } from "@langchain/mongodb";
import { getEmbeddings } from "./gemini.js";

const VECTOR_COLLECTION_NAME =
  process.env.VECTOR_COLLECTION_NAME || "document_chunks";
const VECTOR_INDEX_NAME = process.env.VECTOR_INDEX_NAME || "vector_index";

/**
 * Returns the native MongoDB collection used to store document chunks and vectors.
 */
export const getChunksCollection = () => {
  if (!mongoose.connection?.db) {
    throw new Error("MongoDB is not connected.");
  }

  return mongoose.connection.db.collection(VECTOR_COLLECTION_NAME);
};

/**
 * Creates a LangChain MongoDBAtlasVectorSearch instance backed by Gemini embeddings.
 */
export const getVectorStore = () => {
  return new MongoDBAtlasVectorSearch(getEmbeddings(), {
    collection: getChunksCollection(),
    indexName: VECTOR_INDEX_NAME,
    textKey: "text",
    embeddingKey: "embedding",
  });
};

/**
 * Generates embeddings for chunked LangChain Documents and stores them in MongoDB.
 */
export const storeDocumentChunks = async (chunks) => {
  if (!chunks || chunks.length === 0) {
    return 0;
  }

  const vectorStore = getVectorStore();
  await vectorStore.addDocuments(chunks);
  return chunks.length;
};

/**
 * Removes all stored vector chunks belonging to a specific document.
 */
export const deleteDocumentChunks = async (documentId) => {
  const collection = getChunksCollection();
  await collection.deleteMany({ documentId: String(documentId) });
};

/**
 * Retrieves the top-k most relevant chunks for a query using MongoDB Atlas Vector Search.
 */
export const retrieveRelevantChunks = async ({
  query,
  userId,
  documentId,
  k = 5,
}) => {
  const vectorStore = getVectorStore();

  const preFilter = {
    userId: { $eq: String(userId) },
  };

  if (documentId) {
    preFilter.documentId = { $eq: String(documentId) };
  }

  const results = await vectorStore.similaritySearchWithScore(query, k, {
    preFilter,
  });

  return results.map(([doc, score]) => ({
    content: doc.pageContent,
    metadata: doc.metadata,
    score,
  }));
};

/**
 * Returns a LangChain VectorStoreRetriever scoped to a user and optional document.
 */
export const getDocumentRetriever = ({ userId, documentId, k = 5 }) => {
  const vectorStore = getVectorStore();

  const preFilter = {
    userId: { $eq: String(userId) },
  };

  if (documentId) {
    preFilter.documentId = { $eq: String(documentId) };
  }

  return vectorStore.asRetriever({
    k,
    filter: { preFilter },
  });
};
