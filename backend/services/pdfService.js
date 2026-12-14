import { PDFParse } from "pdf-parse";

/**
 * Verifies that a buffer starts with the PDF magic header (%PDF-).
 */
const isValidPdfBuffer = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) {
    return false;
  }

  return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
};

/**
 * Extracts full text, total page count, and per-page text from a PDF buffer.
 */
export const extractTextFromPdf = async (buffer) => {
  if (!isValidPdfBuffer(buffer)) {
    const error = new Error("Uploaded file is not a valid PDF document.");
    error.statusCode = 400;
    throw error;
  }

  const parser = new PDFParse({ data: buffer });

  try {
    const result = await parser.getText();
    const cleanedText = (result.text || "").trim();

    if (!cleanedText) {
      const error = new Error(
        "No extractable text found in this PDF. Scanned image-only PDFs are not supported yet."
      );
      error.statusCode = 422;
      throw error;
    }

    const pages = (result.pages || []).map((page) => ({
      pageNumber: page.num,
      text: (page.text || "").trim(),
    }));

    return {
      text: cleanedText,
      totalPages: result.total || pages.length,
      pages,
    };
  } finally {
    await parser.destroy();
  }
};
