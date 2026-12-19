# 📄 AI PDF Chat Assistant

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google-Gemini-8E75B2?logo=googlegemini&logoColor=white)
![LangChain](https://img.shields.io/badge/LangChain-RAG-1C3C3C?logo=langchain&logoColor=white)
![Vercel](https://img.shields.io/badge/Frontend-Vercel-000000?logo=vercel&logoColor=white)
![Render](https://img.shields.io/badge/Backend-Render-46E3B7?logo=render&logoColor=black)

An AI-powered PDF question-answering application that allows users to upload PDF documents and ask questions about their content using a Retrieval-Augmented Generation (RAG) workflow.

The application uses **React.js** for the frontend, **Node.js & Express.js** for the backend, **LangChain** for document retrieval, and **Google Gemini** for embeddings and context-aware answer generation.

## 🌐 Live Demo

**👉 [ai-pdf-chat-assistant-eight.vercel.app](https://ai-pdf-chat-assistant-eight.vercel.app)**

> ⏳ The backend runs on Render's free plan and sleeps when nobody is using it. If the first upload is slow, wait about a minute while the server wakes up, then try again.

![AI PDF Chat Assistant answering a question with page citations](docs/screenshot.png)

*Asking a question about an uploaded report: the answer cites page numbers, and clicking a source shows the exact passage.*

---

## 📚 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [How It Works](#-how-it-works)
- [Project Structure](#-project-structure)
- [Installation](#️-installation)
- [Environment Variables](#-environment-variables)
- [Run the Application](#-run-the-application)
- [API Endpoints](#-api-endpoints)
- [Tests](#-tests)
- [Deployment](#️-deployment)
- [Use Cases](#-use-cases)
- [Future Improvements](#-future-improvements)
- [Author](#-author)

---

## ⭐ Features

- 📄 Drag-and-drop PDF upload with size and file-type checks
- 🔍 Page-by-page text extraction with overlapping, word-safe chunking
- 🧠 Fast batched embeddings using Google Gemini
- 🔎 Semantic similarity search with LangChain `MemoryVectorStore`
- 📑 Answers cite page numbers — click a source to see the exact passage
- ⚡ Answers stream in word by word, with a Stop button
- 💬 Chat interface with follow-up questions (recent history is sent as context)
- 📝 Markdown-formatted answers and suggested starter questions
- 👥 Each upload gets its own document ID, so multiple users don't overwrite each other
- 🔒 PDFs are processed in memory and never stored on disk
- 🛡️ Reduces hallucinations by answering only from retrieved PDF context
- 🌙 Light and dark mode

---

## 🧰 Tech Stack

| Component | Technology |
|---|---|
| Frontend | React.js, Vite, CSS |
| Backend | Node.js, Express.js |
| AI / LLM | Google Gemini |
| Embeddings | Gemini Embedding |
| RAG Framework | LangChain |
| Vector Store | LangChain MemoryVectorStore |
| PDF Processing | pdf-parse |
| API Architecture | REST APIs |
| File Upload | Multer (in-memory) |
| Markdown | react-markdown |
| Testing | Node.js test runner |
| Hosting | Vercel (frontend), Render (backend) |

---

## 🧠 How It Works

```text
User Uploads PDF
        ↓
React Frontend
        ↓
Node.js + Express API
        ↓
PDF Text Extraction
        ↓
Text Chunking
        ↓
Gemini Embeddings
        ↓
LangChain MemoryVectorStore
        ↓
Semantic Similarity Search
        ↓
Relevant Document Context
        ↓
Gemini LLM
        ↓
Context-Aware Answer
```

The system follows a **Retrieval-Augmented Generation (RAG)** approach. Instead of sending the entire document to the language model, it retrieves the most relevant chunks for the user's question and provides them as context to Gemini.

**Step by step:**

1. User uploads a PDF.
2. `pdf-parse` extracts text from each page.
3. Each page's text is divided into overlapping chunks tagged with the page number.
4. Gemini generates embeddings for the chunks in batches.
5. LangChain stores the embeddings in a `MemoryVectorStore` for that document.
6. The user's question is converted into an embedding.
7. Semantic similarity search retrieves the most relevant chunks.
8. Retrieved context, recent chat history and the question are sent to Gemini.
9. Gemini generates a context-aware response that cites page numbers.
10. The answer and its sources are displayed on the React frontend.

---

## 📁 Project Structure

```text
AI-PDF-Chat-Assistant/
│
├── backend/
│   ├── controllers/
│   │   └── chatController.js
│   ├── routes/
│   │   └── chatRoutes.js
│   ├── services/
│   │   ├── pdfService.js
│   │   ├── embeddingService.js
│   │   ├── geminiService.js
│   │   └── documentStore.js
│   ├── utils/
│   │   └── chunkText.js
│   ├── tests/
│   ├── app.js
│   ├── config.js
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── api.js
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── docs/
│   └── screenshot.png
│
├── render.yaml
├── .gitignore
└── README.md
```

---

## 🛠️ Installation

### 1. Clone the Repository

```bash
git clone https://github.com/Happy0936/AI-PDF-Chat-Assistant.git
cd AI-PDF-Chat-Assistant
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Install Frontend Dependencies

```bash
cd ../frontend
npm install
```

---

## 🔐 Environment Variables

Copy the example file inside the `backend` directory and add your key:

```bash
cd backend
cp .env.example .env
```

```env
GEMINI_API_KEY=your_google_gemini_api_key
```

Other optional settings (port, models, chunk size, upload limit and more) are listed in `.env.example` and the [backend README](backend/README.md).

You can obtain a Gemini API key from Google AI Studio.

> ⚠️ Never commit your `.env` file or API key to GitHub.

---

## 🚀 Run the Application

### Start Backend

Open a terminal:

```bash
cd backend
npm run dev
```

Backend runs on:

```text
http://localhost:3000
```

### Start Frontend

Open another terminal:

```bash
cd frontend
npm run dev
```

Frontend runs on:

```text
http://localhost:5173
```

Open the frontend URL in your browser, upload a PDF, and start asking questions.

---

## 📬 API Endpoints

### Upload PDF

```http
POST /api/chat/upload
```

Request type:

```text
multipart/form-data
```

Form field:

```text
pdf
```

The backend extracts the text page by page, creates chunks, generates embeddings, and stores them in a vector store for this document.

Response:

```json
{
  "message": "PDF processed and indexed.",
  "documentId": "3f6c2a1e-...",
  "fileName": "report.pdf",
  "pageCount": 12,
  "chunkCount": 40
}
```

### Ask Question

```http
POST /api/chat/ask
```

Request body:

```json
{
  "documentId": "3f6c2a1e-...",
  "question": "What is the main objective of this document?",
  "history": [
    { "role": "user", "content": "Who wrote this report?" },
    { "role": "assistant", "content": "It was written by ..." }
  ]
}
```

`history` is optional and lets the assistant understand follow-up questions.

Response:

```json
{
  "answer": "The main objective is ... (p. 2)",
  "sources": [{ "page": 2, "text": "...", "score": 0.83 }]
}
```

### Ask Question (Streaming)

```http
POST /api/chat/ask/stream
```

Same request body as `/ask`. The answer is streamed as newline-delimited JSON, one event per line:

```text
{"type":"sources","sources":[{"page":2,"text":"...","score":0.83}]}
{"type":"token","text":"The main "}
{"type":"token","text":"objective is ..."}
{"type":"done"}
```

The frontend uses this endpoint so answers appear as they are written.

### Remove a Document

```http
DELETE /api/chat/:documentId
```

### Health Check

```http
GET /api/health
```

---

## 🧪 Tests

```bash
cd backend
npm test
```

---

## ☁️ Deployment

This project is live:

| Part | URL |
|---|---|
| 🌐 Frontend (Vercel) | https://ai-pdf-chat-assistant-eight.vercel.app |
| ⚙️ Backend API (Render) | https://ai-pdf-chat-backend-ueof.onrender.com |
| ❤️ Health check | https://ai-pdf-chat-backend-ueof.onrender.com/api/health |

Every push to `main` redeploys both automatically.

To deploy your own copy, follow the steps below.

The backend keeps uploaded documents in memory, so it needs an always-running server (not serverless functions). A simple free setup:

| Part | Platform |
|---|---|
| Backend (Express API) | [Render](https://render.com) |
| Frontend (React) | [Vercel](https://vercel.com) |

### 1. Backend on Render

This repository includes a `render.yaml` blueprint.

1. On Render, choose **New → Blueprint** and select this repository.
2. Enter your `GEMINI_API_KEY` when asked. Leave `CORS_ORIGIN` for now if you don't have the frontend URL yet.
3. After deploying, copy the backend URL, e.g. `https://ai-pdf-chat-backend.onrender.com`, and open `/api/health` on it to check it says `{"status":"ok"}`.

### 2. Frontend on Vercel

1. On Vercel, choose **Add New → Project** and import this repository.
2. Set **Root Directory** to `frontend` (Vercel detects Vite automatically).
3. Add an environment variable `VITE_API_URL` with your Render backend URL.
4. Deploy and copy the frontend URL.

### 3. Connect them

Back on Render, set `CORS_ORIGIN` to your Vercel URL (e.g. `https://ai-pdf-chat.vercel.app`) and save. The service redeploys automatically.

> ℹ️ On Render's free plan the backend sleeps after about 15 minutes without traffic. The first request after that takes around a minute, and uploaded PDFs need to be uploaded again. A paid plan keeps it always on.

---

## 🎯 Use Cases

- Research paper analysis
- Resume and document Q&A
- Study material exploration
- Report summarization and querying
- Knowledge-base document search
- AI-powered document assistance

---

## 🔮 Future Improvements

- Ask questions across multiple PDFs at once
- Add persistent vector database storage
- OCR support for scanned PDFs
- Add user authentication
- Automatic retry when the Gemini API is busy

---

## 👩‍💻 Author

**Happy Kumari**

GitHub: [Happy0936](https://github.com/Happy0936)

---

## 📄 License

This project is intended for educational and development purposes.
