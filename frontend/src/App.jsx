import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { askQuestionStream, deleteDocument, uploadPdf } from "./api";
import "./App.css";

const SUGGESTIONS = [
  "Summarize this document in 5 bullet points.",
  "What is the main objective of this document?",
  "List the key terms and their meanings.",
];

// Show at most this many page thumbnails in the document panel
const MAX_THUMBS = 60;

function Logo() {
  return (
    <svg className="logo" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M7 3h13l6 6v20H7z" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2" />
      <path d="M20 3v6h6" fill="none" stroke="var(--ink)" strokeWidth="2" />
      <rect x="10" y="14" width="13" height="4" rx="1" fill="var(--highlight)" />
      <path d="M11 22h11M11 25h7" stroke="var(--ink)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function Header() {
  return (
    <header className="topbar">
      <a className="brand" href="/">
        <Logo />
        <span>AI PDF Chat Assistant</span>
      </a>
      <a
        className="topbar-link"
        href="https://github.com/Happy0936/AI-PDF-Chat-Assistant"
        target="_blank"
        rel="noreferrer"
      >
        View on GitHub
      </a>
    </header>
  );
}

function UploadScreen({ onUploaded }) {
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState({ type: "", text: "" });
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);

  const handleFile = async (file) => {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setStatus({ type: "error", text: "That file isn't a PDF. Choose a file ending in .pdf." });
      return;
    }
    setUploading(true);
    setStatus({ type: "info", text: `Reading "${file.name}". Larger files take a little longer.` });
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
    <main className="landing">
      <section className="hero">
        <h1>Ask your PDF anything.</h1>
        <p className="lede">
          Upload a document, ask questions in plain language, and get answers that point to the
          exact page they came from.
        </p>
        <ol className="steps">
          <li>
            <strong>Upload a PDF</strong>
            <span>Reports, papers, notes or contracts, up to 20 MB.</span>
          </li>
          <li>
            <strong>Ask a question</strong>
            <span>Follow-up questions remember the conversation.</span>
          </li>
          <li>
            <strong>Check the page</strong>
            <span>Every answer lists its pages, with the passage one click away.</span>
          </li>
        </ol>
      </section>

      <section className="drop-area">
        <div
          className={`sheet dropzone ${dragging ? "dragging" : ""} ${uploading ? "busy" : ""}`}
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
          aria-label="Upload a PDF"
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf"
            hidden
            onChange={(e) => handleFile(e.target.files[0])}
          />
          <div className="sheet-lines" aria-hidden="true">
            <span />
            <span className="marked" />
            <span />
            <span className="short" />
          </div>
          {uploading ? (
            <>
              <div className="spinner" aria-hidden="true" />
              <p className="drop-title">Reading your PDF…</p>
            </>
          ) : (
            <>
              <p className="drop-title">Drop a PDF here</p>
              <p className="drop-or">or</p>
              <span className="button primary">Choose a file</span>
            </>
          )}
        </div>
        {status.text && (
          <p className={`status ${status.type}`} role={status.type === "error" ? "alert" : "status"}>
            {status.text}
          </p>
        )}
      </section>
    </main>
  );
}

function Sources({ sources }) {
  const [open, setOpen] = useState(null);
  if (!sources?.length) return null;
  return (
    <div className="sources">
      <span className="sources-label">From</span>
      {sources.map((s, i) => (
        <button
          key={i}
          className={`page-tab ${open === i ? "active" : ""}`}
          onClick={() => setOpen(open === i ? null : i)}
          aria-expanded={open === i}
        >
          p. {s.page}
        </button>
      ))}
      {open !== null && (
        <blockquote className="passage">
          <mark>{sources[open].text}</mark>
        </blockquote>
      )}
    </div>
  );
}

function DocumentPanel({ doc, citedPages, onReset }) {
  const pages = Array.from({ length: Math.min(doc.pageCount, MAX_THUMBS) }, (_, i) => i + 1);
  return (
    <aside className="doc-panel">
      <div className="doc-head">
        <Logo />
        <div>
          <p className="doc-name" title={doc.fileName}>
            {doc.fileName}
          </p>
          <p className="doc-meta">
            {doc.pageCount} {doc.pageCount === 1 ? "page" : "pages"}
          </p>
        </div>
      </div>

      <div className="thumbs" aria-label="Pages used in the latest answer">
        {pages.map((p) => (
          <span key={p} className={`thumb ${citedPages.has(p) ? "cited" : ""}`}>
            {p}
          </span>
        ))}
        {doc.pageCount > MAX_THUMBS && <span className="thumb more">+{doc.pageCount - MAX_THUMBS}</span>}
      </div>
      <p className="thumbs-hint">
        {citedPages.size
          ? "Highlighted pages were used in the latest answer."
          : "Pages used in an answer will be highlighted here."}
      </p>

      <button className="button ghost" onClick={onReset}>
        Upload another PDF
      </button>
    </aside>
  );
}

function ChatScreen({ doc, onReset }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);
  const abortRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Pages cited by the most recent finished answer
  const citedPages = useMemo(() => {
    const last = [...messages].reverse().find((m) => m.role === "assistant" && m.sources?.length);
    return new Set(last ? last.sources.map((s) => s.page) : []);
  }, [messages]);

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
          onSources: (sources) => updateLast(() => ({ pendingSources: sources })),
          onToken: (t) => updateLast((last) => ({ content: last.content + t })),
        },
        controller.signal
      );
      updateLast((last) => ({ streaming: false, sources: last.pendingSources }));
    } catch (err) {
      if (err.name === "AbortError") {
        updateLast((last) => ({
          streaming: false,
          sources: last.pendingSources,
          content: last.content ? `${last.content}\n\n*Stopped.*` : "*Stopped.*",
        }));
      } else {
        updateLast(() => ({ streaming: false, content: err.message, error: true }));
      }
    } finally {
      abortRef.current = null;
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  return (
    <main className="workspace">
      <DocumentPanel doc={doc} citedPages={citedPages} onReset={onReset} />

      <section className="chat" aria-label="Conversation">
        <div className="messages">
          {messages.length === 0 && (
            <div className="empty">
              <h2>What would you like to know?</h2>
              <p>Ask your own question, or start with one of these.</p>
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
            m.role === "user" ? (
              <div key={i} className="msg user">
                <p>{m.content}</p>
              </div>
            ) : (
              <article key={i} className={`msg answer ${m.error ? "error" : ""}`}>
                {m.streaming && !m.content ? (
                  <p className="thinking">Looking through your document…</p>
                ) : (
                  <div className={`answer-body ${m.streaming ? "streaming" : ""}`}>
                    <ReactMarkdown>{m.content}</ReactMarkdown>
                  </div>
                )}
                {!m.streaming && <Sources sources={m.sources} />}
              </article>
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
            ref={inputRef}
            rows={1}
            placeholder={`Ask about ${doc.fileName}`}
            aria-label="Your question"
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
            <button type="button" className="button stop" onClick={() => abortRef.current?.abort()}>
              Stop
            </button>
          ) : (
            <button type="submit" className="button primary" disabled={!input.trim()}>
              Ask
            </button>
          )}
        </form>
        <p className="composer-hint">Enter to ask, Shift + Enter for a new line.</p>
      </section>
    </main>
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
      <Header />
      {doc ? (
        <ChatScreen key={doc.documentId} doc={doc} onReset={reset} />
      ) : (
        <UploadScreen onUploaded={setDoc} />
      )}
      <footer className="footer">
        Built by{" "}
        <a href="https://github.com/Happy0936" target="_blank" rel="noreferrer">
          Happy Kumari
        </a>{" "}
        with React, Node.js and Google Gemini.
      </footer>
    </div>
  );
}

export default App;
