# Backend — AI PDF Chat Assistant

Node.js + Express API that indexes uploaded PDFs with Gemini embeddings and answers questions about them with Gemini (RAG).

See the [main README](../README.md) for the full project overview.

## Setup

```bash
npm install
cp .env.example .env   # then add your GEMINI_API_KEY
npm run dev            # restarts on file changes
# or
npm start
```

Run the tests:

```bash
npm test
```

## Configuration

All settings live in `.env` (see `.env.example`). Only `GEMINI_API_KEY` is required.

| Variable | Default | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | — | Google Gemini API key |
| `PORT` | `3000` | Server port |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin(s), comma-separated |
| `GEMINI_CHAT_MODEL` | `gemini-3.7-flash` | Model that writes answers |
| `GEMINI_EMBEDDING_MODEL` | `gemini-embedding-001` | Model that creates embeddings |
| `MAX_FILE_SIZE_MB` | `20` | Largest PDF accepted |
| `CHUNK_SIZE` / `CHUNK_OVERLAP` | `1000` / `200` | Chunk length and overlap, in characters |
| `TOP_K` | `4` | Chunks retrieved per question |
| `DOCUMENT_TTL_MINUTES` | `60` | Unused documents are removed from memory after this |

## Structure

```text
backend/
├── app.js                     # Express app, CORS, error handling
├── config.js                  # Reads settings from .env
├── routes/chatRoutes.js       # Upload (multer, in-memory) and ask routes
├── controllers/chatController.js
├── services/
│   ├── pdfService.js          # Page-by-page text extraction + chunking
│   ├── embeddingService.js    # Batched Gemini embeddings + vector search
│   ├── geminiService.js       # Prompt building and answer generation
│   └── documentStore.js       # One vector store per uploaded document
├── utils/chunkText.js         # Overlapping, word-safe text chunking
└── tests/
```
