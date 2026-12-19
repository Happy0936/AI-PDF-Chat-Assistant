import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { askQuestionStream, deleteDocument, uploadPdf } from "./api";
import "./App.css";

const SUGGESTIONS = [
  "Summarize this document in 5 bullet points.",
  "What is the main objective of this document?",
  "List the key terms and their meanings.",
];

function UploadPanel({ onUploaded }) {
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState({ type: "", text: "" });
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);

  const handleFile = async (file) => {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setStatus({ type: "error", text: "Please choose a PDF file." });
      return;
    }
    setUploading(true);
    setStatus({ type: "info", text: `Reading and indexing "${file.name}"…` });
    try {
      const doc = await uploadPdf(file);
      onUploaded(doc);
    } catch (err) {
      setStatus({ type: "error", text: err.message });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="upload-wrap">
      <div
        className={`dropzone ${dragging ? "dragging" : ""} ${uploading ? "busy" : ""}`}
        onClick={() => !uploading && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!uploading) handleFile(e.dataTransfer.files[0]);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          hidden
          onChange={(e) => handleFile(e.target.files[0])}
        />
        {uploading ? <div className="spinner" /> : <div className="drop-icon">📄</div>}
        <p className="drop-title">
          {uploading ? "Processing your PDF…" : "Drop a PDF here or click to browse"}
        </p>
        <p className="drop-hint">Text-based PDFs work best · max 20 MB</p>
      </div>
      {status.text && <p className={`status ${status.type}`}>{status.text}</p>}
    </div>
  );
}

function Sources({ sources }) {
  const [open, setOpen] = useState(null);
  if (!sources?.length) return null;
  return (
    <div className="sources">
      <span className="sources-label">Sources:</span>
      {sources.map((s, i) => (
        <button
          key={i}
          className={`source-chip ${open === i ? "active" : ""}`}
          onClick={() => setOpen(open === i ? null : i)}
        >
          Page {s.page}
        </button>
      ))}
      {open !== null && <blockquote className="source-text">{sources[open].text}</blockquote>}
    </div>
  );
}

function Chat({ doc, onReset }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Stop any answer still streaming when leaving this document
  useEffect(() => () => abortRef.current?.abort(), []);

  // Changes the last message (the answer being written)
  const updateLast = (change) =>
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      return [...prev.slice(0, -1), { ...last, ...change(last) }];
    });

  const send = async (text) => {
    const question = (text ?? input).trim();
    if (!question || loading) return;

    const history = messages
      .filter((m) => !m.error && m.content)
      .map(({ role, content }) => ({ role, content }));

    setMessages((prev) => [
      ...prev,
      { role: "user", content: question },
      { role: "assistant", content: "", streaming: true },
    ]);
    setInput("");
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await askQuestionStream(
        doc.documentId,
        question,
        history,
        {
          onSources: (sources) => updateLast(() => ({ sources })),
          onToken: (text) => updateLast((last) => ({ content: last.content + text })),
        },
        controller.signal
      );
      updateLast(() => ({ streaming: false }));
    } catch (err) {
      if (err.name === "AbortError") {
        updateLast((last) => ({
          streaming: false,
          content: last.content ? `${last.content}\n\n*(stopped)*` : "*(stopped)*",
        }));
      } else {
        updateLast(() => ({ streaming: false, content: err.message, error: true, sources: null }));
      }
    } finally {
      abortRef.current = null;
      setLoading(false);
    }
  };

  return (
    <div className="chat">
      <div className="doc-bar">
        <div>
          <strong>📄 {doc.fileName}</strong>
          <span className="doc-meta">
            {doc.pageCount} pages · {doc.chunkCount} chunks indexed
          </span>
        </div>
        <button className="ghost" onClick={onReset}>
          New PDF
        </button>
      </div>

      <div className="messages">
        {messages.length === 0 && (
          <div className="empty">
            <p>Ask anything about your document. Try:</p>
            <div className="suggestions">
              {SUGGESTIONS.map((s) => (
                <button key={s} className="suggestion" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) =>
          m.streaming && !m.content ? (
            // Waiting for the first words of the answer
            <div key={i} className="message assistant typing">
              <span />
              <span />
              <span />
            </div>
          ) : (
            <div
              key={i}
              className={`message ${m.role} ${m.error ? "error" : ""} ${m.streaming ? "streaming" : ""}`}
            >
              {m.role === "assistant" ? (
                <>
                  <ReactMarkdown>{m.content}</ReactMarkdown>
                  {!m.streaming && <Sources sources={m.sources} />}
                </>
              ) : (
                <p>{m.content}</p>
              )}
            </div>
          )
        )}
        <div ref={endRef} />
      </div>

      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <textarea
          rows={1}
          placeholder="Ask a question about your document…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
        />
        {loading ? (
          <button type="button" className="stop" onClick={() => abortRef.current?.abort()}>
            Stop
          </button>
        ) : (
          <button type="submit" disabled={!input.trim()}>
            Send
          </button>
        )}
      </form>
    </div>
  );
}

function App() {
  const [doc, setDoc] = useState(null);

  const reset = () => {
    if (doc) deleteDocument(doc.documentId);
    setDoc(null);
  };

  return (
    <div className="app">
      <header>
        <h1>AI PDF Chat Assistant</h1>
        <p className="subtitle">Upload a PDF and chat with it. Answers cite the pages they come from.</p>
      </header>
      <main className="card">
        {doc ? <Chat key={doc.documentId} doc={doc} onReset={reset} /> : <UploadPanel onUploaded={setDoc} />}
      </main>
    </div>
  );
}

export default App;
