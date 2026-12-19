// Central place for all settings that can be changed through backend/.env
require("dotenv").config({ quiet: true });

const toInt = (value, fallback) => {
  const n = parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

module.exports = {
  port: toInt(process.env.PORT, 3000),
  geminiApiKey: process.env.GEMINI_API_KEY,

  // Models
  chatModel: process.env.GEMINI_CHAT_MODEL || "gemini-3.7-flash",
  embeddingModel: process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001",

  // Comma-separated list of allowed frontend origins, e.g. "http://localhost:5173"
  corsOrigins: (process.env.CORS_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, "")) // "https://x.app/" -> "https://x.app"
    .filter(Boolean),

  // Upload limits
  maxFileSizeMb: toInt(process.env.MAX_FILE_SIZE_MB, 20),

  // Retrieval settings
  chunkSize: toInt(process.env.CHUNK_SIZE, 1000),
  chunkOverlap: toInt(process.env.CHUNK_OVERLAP, 200),
  topK: toInt(process.env.TOP_K, 4),

  // How long an uploaded document is kept in memory without use (minutes)
  documentTtlMinutes: toInt(process.env.DOCUMENT_TTL_MINUTES, 60),
};
