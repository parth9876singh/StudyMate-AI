# StudyMate AI — Intelligent Document Learning Assistant

StudyMate AI is a full-stack AI-powered learning platform built with **Node.js, Express, MongoDB Atlas Vector Search, LangChain.js, LangGraph.js, Google Gemini, and React**. Students can upload PDF study materials, ask grounded questions with page-number citations, generate structured summaries, take auto-graded MCQ quizzes, organize personal study notes, and track their learning progress.

---

## Tech Stack

### Backend (`backend/`)
- **Runtime & Framework:** Node.js (ES Modules), Express 5 (`express`)
- **Database & ODM:** MongoDB Atlas, Mongoose (`mongoose`)
- **Authentication & Security:** JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `zod`
- **PDF & File Handling:** `multer` (memory storage, 10 MB PDF limit), `pdf-parse` v2 (`PDFParse`)
- **AI & RAG:**
  - `langchain`, `@langchain/core`, `@langchain/textsplitters`
  - `@langchain/google-genai` (`ChatGoogleGenerativeAI`, `GoogleGenerativeAIEmbeddings`)
  - `@langchain/mongodb` (`MongoDBAtlasVectorSearch`)
  - `@langchain/langgraph` (`StateGraph`, `MemorySaver`)

### Frontend (`frontend/`)
- **Framework & Build:** React 19, Vite, Tailwind CSS v4
- **Routing & State:** `react-router`, `zustand`, `@tanstack/react-query`
- **Forms & Validation:** `react-hook-form`, `@hookform/resolvers`, `zod`
- **UI & Visualization:** `lucide-react`, `recharts`, `react-dropzone`, `react-markdown`, `remark-gfm`, `react-hot-toast`

---

## Application Workflow

### 1. PDF Upload & Vector Indexing Workflow
1. User uploads a PDF from the Document Library (`POST /api/documents`).
2. `uploadMiddleware.js` validates MIME type (`application/pdf`), `.pdf` extension, and 10 MB size limit.
3. `pdfService.js` verifies `%PDF-` magic bytes and extracts full text, page count, and per-page text using `PDFParse`.
4. `textProcessor.js` cleans the text and splits each page into overlapping LangChain `Document` chunks (`chunkSize: 1000`, `chunkOverlap: 200`) tagged with `documentId`, `userId`, `documentTitle`, `pageNumber`, and `chunkIndex`.
5. `vectorStore.js` generates Gemini embeddings (`gemini-embedding-001`) and stores the chunks + vectors in the `document_chunks` MongoDB collection.

### 2. LangGraph.js Conversational AI Workflow (`POST /api/chat`)
```text
START ─▶ classifyIntent ─┬─ "qa"      ─▶ retrieveContext ─▶ generateQaAnswer ─┐
                         ├─ "summary" ─▶ generateSummary ─────────────────────┼─▶ formatAndValidate ─▶ END
                         ├─ "quiz"    ─▶ generateQuiz ────────────────────────┤
                         └─ "general" ─▶ generateGeneralReply ────────────────┘
```
1. **Intent Classification (`classifyIntent`):** Uses Gemini structured output (`intentSchema`) to route the user's message to `qa`, `summary`, `quiz`, or `general`.
2. **RAG Retrieval (`retrieveContext` → `generateQaAnswer`):** Uses `MongoDBAtlasVectorSearch.asRetriever()` pre-filtered by `userId` and `documentId` to fetch the top 5 relevant chunks, combines them with recent conversation history, and returns a grounded answer with page-number citations.
3. **Summary / Quiz / General:** Generates structured study summaries, 4-option MCQ quizzes, or conversational replies.
4. **Validation & Persistent Memory (`formatAndValidate`):** Validates the response with Zod (`validatedResponseSchema`), updates LangGraph `MemorySaver` (hydrated from MongoDB on server restart), and saves messages to the `Conversation` collection.

### 3. Summaries, Quizzes, Notes & Progress
- **AI Summaries (`/summaries` & `/documents/:id`):** Generate Brief, Standard, or Detailed summaries (`POST /api/documents/:id/summary`), copy to clipboard, or download as `.md`.
- **Quizzes (`/quizzes` & `/quizzes/:id`):** Generate custom MCQs by topic, difficulty (`easy`, `medium`, `hard`), and question count (`POST /api/quizzes/generate`), step through questions, submit answers (`POST /api/quizzes/:id/submit`), and review explanations.
- **Study Notes (`/notes`):** Notion-inspired 3-pane editor with folders, rich-text toolbar (headings, bold, italic, highlights, lists, checklists), autosave (`PUT /api/notes/:id`), and an AI assistant sidebar.
- **My Progress (`/analytics`):** Live metrics and Recharts visualizations computed from persisted documents, quizzes, conversations, and notes.

---

## Project Structure

```text
Studymate-AI/
├── backend/
│   ├── ai/
│   │   ├── gemini.js               # Gemini chat & embedding model factories
│   │   ├── vectorStore.js          # MongoDBAtlasVectorSearch & retriever
│   │   ├── prompts/ragPrompt.js    # ChatPromptTemplate for grounded Q&A
│   │   ├── rag/
│   │   │   ├── textProcessor.js    # Text cleaning & page-aware chunking
│   │   │   └── ragService.js       # LCEL RAG pipeline
│   │   └── graph/
│   │       ├── state.js            # LangGraph Annotation state & Zod schemas
│   │       ├── nodes.js            # Intent, retrieval, QA, summary, quiz nodes
│   │       └── studyMateGraph.js   # Compiled StateGraph + MemorySaver
│   ├── config/db.js                # MongoDB Atlas connection
│   ├── controllers/                # auth, document, chat, quiz, note
│   ├── middleware/                 # JWT protect & Multer PDF upload
│   ├── models/                     # User, Document, Conversation, Quiz, Note
│   ├── routes/                     # Express routers
│   ├── services/pdfService.js      # pdf-parse v2 text extraction
│   └── server.js                   # Express app entry point
└── frontend/
    └── src/
        ├── components/             # Layout, Logo, ThemeToggle
        ├── lib/api.js              # Axios client with JWT & 401 handling
        ├── pages/                  # Landing, Auth, Dashboard, Documents, Chat,
        │                           # Summaries, Quizzes, Notes, Analytics
        └── store/                  # Zustand auth & theme stores
```

---

## API Endpoints

- **Auth (`/api/auth`):** `POST /register`, `POST /login`, `GET /me`
- **Documents (`/api/documents`):** `POST /`, `GET /`, `GET /:id`, `DELETE /:id`, `POST /:id/ask`, `POST /:id/summary`
- **Chat (`/api/chat`):** `POST /`, `GET /`, `GET /:threadId`, `DELETE /:threadId`
- **Quizzes (`/api/quizzes`):** `POST /generate`, `GET /`, `GET /:id`, `POST /:id/submit`
- **Notes (`/api/notes`):** `GET /`, `POST /`, `PUT /:id`, `DELETE /:id`
- **Health:** `GET /api/health`

---

## Local Setup

### 1. MongoDB Atlas Vector Search Index
Create a Vector Search index named `vector_index` on the `document_chunks` collection in MongoDB Atlas:

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 3072,
      "similarity": "cosine"
    },
    {
      "type": "filter",
      "path": "userId"
    },
    {
      "type": "filter",
      "path": "documentId"
    }
  ]
}
```

### 2. Backend Setup
```bash
cd backend
npm install
```
Copy `backend/.env.example` to `backend/.env` and fill in your credentials (`MONGO_URI`, `JWT_SECRET`, `GOOGLE_API_KEY`):
```bash
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open the local Vite URL (default `http://localhost:5173`) in your browser.
