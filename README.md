# 📄 AI PDF Chat Assistant

An AI-powered PDF question-answering application that allows users to upload PDF documents and ask questions about their content using a Retrieval-Augmented Generation (RAG) workflow.

The application uses **React.js** for the frontend, **Node.js & Express.js** for the backend, **LangChain** for document retrieval, and **Google Gemini** for embeddings and context-aware answer generation.

---

## ⭐ Features

- 📄 Drag-and-drop PDF upload with size and file-type checks
- 🔍 Page-by-page text extraction with overlapping, word-safe chunking
- 🧠 Fast batched embeddings using Google Gemini
- 🔎 Semantic similarity search with LangChain `MemoryVectorStore`
- 📑 Answers cite page numbers — click a source to see the exact passage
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

## 🔄 RAG Workflow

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
- Stream answers word by word
- OCR support for scanned PDFs
- Add user authentication
- Deploy frontend and backend to cloud platforms

---

## 👩‍💻 Author

**Happy Kumari**

GitHub: [Happy0936](https://github.com/Happy0936)

---

## 📄 License

This project is intended for educational and development purposes.
