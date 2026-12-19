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
 * POST /api/chat/ask
 * Body: { documentId, question, history? }
 */
exports.askQuestion = async (req, res, next) => {
  try {
    const { documentId, question, history } = req.body || {};

    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({ error: "Please provide a question." });
    }
    if (question.length > MAX_QUESTION_LENGTH) {
      return res
        .status(400)
        .json({ error: `Questions must be under ${MAX_QUESTION_LENGTH} characters.` });
    }

    const doc = documentStore.get(documentId);
    if (!doc) {
      return res
        .status(404)
        .json({ error: "Document not found or expired. Please upload the PDF again." });
    }

    // Keep only well-formed history entries
    const safeHistory = Array.isArray(history)
      ? history.filter(
          (m) =>
            m &&
            (m.role === "user" || m.role === "assistant") &&
            typeof m.content === "string"
        )
      : [];

    const sources = await embeddingService.queryStore(doc.store, question.trim());
    const answer = await geminiService.askGemini(sources, question.trim(), safeHistory);

    res.json({ answer, sources });
  } catch (err) {
    next(err);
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
