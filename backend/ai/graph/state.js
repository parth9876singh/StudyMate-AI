import { Annotation, messagesStateReducer } from "@langchain/langgraph";
import { z } from "zod";

export const intentSchema = z.object({
  intent: z.enum(["qa", "summary", "quiz", "general"]),
});

export const quizSchema = z.object({
  title: z.string(),
  questions: z
    .array(
      z.object({
        question: z.string(),
        options: z.array(z.string()).length(4),
        correctAnswer: z.string(),
        explanation: z.string(),
      })
    )
    .min(1),
});

export const validatedResponseSchema = z.object({
  intent: z.enum(["qa", "summary", "quiz", "general"]),
  answer: z.string().min(1),
  quiz: quizSchema.nullable(),
  citations: z.array(
    z.object({
      documentId: z.string(),
      documentTitle: z.string(),
      pageNumber: z.number(),
      chunkIndex: z.number(),
      snippet: z.string(),
    })
  ),
});

export const StudyMateState = Annotation.Root({
  messages: Annotation({
    reducer: messagesStateReducer,
    default: () => [],
  }),
  userId: Annotation(),
  documentId: Annotation(),
  userInput: Annotation(),
  intent: Annotation({
    default: () => "qa",
  }),
  retrievedDocs: Annotation({
    default: () => [],
  }),
  answer: Annotation({
    default: () => "",
  }),
  quiz: Annotation({
    default: () => null,
  }),
  citations: Annotation({
    default: () => [],
  }),
});
