import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Document as LangChainDocument } from "@langchain/core/documents";

/**
 * Cleans extracted PDF text by removing control characters,
 * normalizing line endings, and collapsing excessive whitespace.
 */
export const cleanText = (text = "") => {
  return text
    .replace(/\u0000/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

/**
 * Splits per-page PDF text into overlapping LangChain Documents
 * while preserving page numbers and ownership metadata for citations.
 */
export const createChunksFromPages = async ({
  pages,
  documentId,
  userId,
  documentTitle,
  chunkSize = 1000,
  chunkOverlap = 200,
}) => {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize,
    chunkOverlap,
  });

  const chunks = [];
  let chunkIndex = 0;

  for (const page of pages) {
    const cleanedPageText = cleanText(page.text);
    if (!cleanedPageText) {
      continue;
    }

    const splitTexts = await splitter.splitText(cleanedPageText);

    for (const chunkText of splitTexts) {
      chunks.push(
        new LangChainDocument({
          pageContent: chunkText,
          metadata: {
            documentId: String(documentId),
            userId: String(userId),
            documentTitle,
            pageNumber: page.pageNumber,
            chunkIndex,
          },
        })
      );
      chunkIndex += 1;
    }
  }

  return chunks;
};
