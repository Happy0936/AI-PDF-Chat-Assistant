const pdfService = require("../services/pdfService");
const embeddingService = require("../services/embeddingService");
const geminiService = require("../services/geminiService");
const documentStore = require("../services/documentStore");

const MAX_QUESTION_LENGTH = 2000;

/**
 * POST /api/chat/upload
 * Parses the PDF, embeds its chunks and returns a documentId to ask questions with.
 */
exports.uploadPDF = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Please upload a PDF file in the 'pdf' field." });
    }

    const { pageCount, chunks } = await pdfService.parseAndChunk(req.file.buffer);

    if (chunks.length === 0) {
      return res.status(422).json({
        error:
          "No text could be extracted from this PDF. It may be a scanned image — try a text-based PDF.",
      });
    }

    const store = await embeddingService.createStore(chunks);
    const documentId = documentStore.add({
      store,
      fileName: req.file.originalname,
      pageCount,
    });

    console.log(`Indexed "${req.file.originalname}": ${pageCount} pages, ${chunks.length} chunks`);

    res.json({
      message: "PDF processed and indexed.",
      documentId,
      fileName: req.file.originalname,
      pageCount,
      chunkCount: chunks.length,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Checks the body of an ask request.
 * Returns { error, status } when invalid, or { doc, question, history } when valid.
 */
const parseAskRequest = (body) => {
  const { documentId, question, history } = body || {};

  if (typeof question !== "string" || !question.trim()) {
    return { status: 400, error: "Please provide a question." };
  }
  if (question.length > MAX_QUESTION_LENGTH) {
    return { status: 400, error: `Questions must be under ${MAX_QUESTION_LENGTH} characters.` };
  }

  const doc = documentStore.get(documentId);
  if (!doc) {
    return { status: 404, error: "Document not found or expired. Please upload the PDF again." };
  }

  // Keep only well-formed history entries
  const safeHistory = Array.isArray(history)
    ? history.filter(
        (m) =>
          m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string"
      )
    : [];

  return { doc, question: question.trim(), history: safeHistory };
};

/**
 * POST /api/chat/ask
 * Body: { documentId, question, history? }
 * Returns the full answer at once.
 */
exports.askQuestion = async (req, res, next) => {
  try {
    const parsed = parseAskRequest(req.body);
    if (parsed.error) return res.status(parsed.status).json({ error: parsed.error });

    const sources = await embeddingService.queryStore(parsed.doc.store, parsed.question);
    const answer = await geminiService.askGemini(sources, parsed.question, parsed.history);

    res.json({ answer, sources });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/chat/ask/stream
 * Body: { documentId, question, history? }
 * Streams the answer as newline-delimited JSON (one event per line):
 *   {"type":"sources","sources":[...]}
 *   {"type":"token","text":"..."}   (repeated)
 *   {"type":"done"}
 *   {"type":"error","error":"..."}  (only if something fails mid-stream)
 */
exports.askQuestionStream = async (req, res, next) => {
  const parsed = parseAskRequest(req.body);
  if (parsed.error) return res.status(parsed.status).json({ error: parsed.error });

  let sources;
  try {
    sources = await embeddingService.queryStore(parsed.doc.store, parsed.question);
  } catch (err) {
    return next(err);
  }

  res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("X-Accel-Buffering", "no"); // stop proxies from holding back the stream
  res.flushHeaders();

  const send = (event) => res.write(JSON.stringify(event) + "\n");

  // Stop generating if the user closes the page or presses Stop
  let closed = false;
  res.on("close", () => {
    closed = true;
  });

  try {
    send({ type: "sources", sources });
    for await (const text of geminiService.streamGemini(sources, parsed.question, parsed.history)) {
      if (closed) break;
      send({ type: "token", text });
    }
    if (!closed) send({ type: "done" });
  } catch (err) {
    console.error(err);
    if (!closed) send({ type: "error", error: "Something went wrong while generating the answer." });
  } finally {
    res.end();
  }
};

/**
 * DELETE /api/chat/:documentId
 * Removes a document from memory.
 */
exports.deleteDocument = (req, res) => {
  documentStore.remove(req.params.documentId);
  res.json({ message: "Document removed." });
};
