const crypto = require("crypto");
const config = require("../config");

/**
 * Keeps each uploaded document's vector store in memory under its own id,
 * so several users (or several PDFs) don't overwrite each other.
 * Documents unused for DOCUMENT_TTL_MINUTES are removed to free memory.
 */
const documents = new Map();
const ttlMs = config.documentTtlMinutes * 60 * 1000;

exports.add = (data) => {
  const id = crypto.randomUUID();
  documents.set(id, { ...data, lastUsed: Date.now() });
  return id;
};

exports.get = (id) => {
  const doc = documents.get(id);
  if (doc) doc.lastUsed = Date.now();
  return doc;
};

exports.remove = (id) => documents.delete(id);

const cleanup = () => {
  const now = Date.now();
  for (const [id, doc] of documents) {
    if (now - doc.lastUsed > ttlMs) documents.delete(id);
  }
};

// unref() so this timer never keeps the process (or tests) alive
setInterval(cleanup, 5 * 60 * 1000).unref();
