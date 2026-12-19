const { GoogleGenAI } = require("@google/genai");
const { MemoryVectorStore } = require("langchain/vectorstores/memory");
const { Document } = require("langchain/document");
const config = require("../config");

const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });

// The Gemini API accepts up to 100 texts per embedding request
const BATCH_SIZE = 100;

/**
 * LangChain-compatible embeddings class backed by Gemini.
 * Documents are embedded in batches (much faster than one request per chunk),
 * and the task type tells Gemini whether a text is a document or a search query.
 */
class GeminiEmbeddings {
  async embedDocuments(texts) {
    const vectors = [];
    for (let i = 0; i < texts.length; i += BATCH_SIZE) {
      const batch = texts.slice(i, i + BATCH_SIZE);
      const response = await ai.models.embedContent({
        model: config.embeddingModel,
        contents: batch,
        config: { taskType: "RETRIEVAL_DOCUMENT" },
      });
      vectors.push(...response.embeddings.map((e) => e.values));
    }
    return vectors;
  }

  async embedQuery(text) {
    const response = await ai.models.embedContent({
      model: config.embeddingModel,
      contents: text,
      config: { taskType: "RETRIEVAL_QUERY" },
    });
    return response.embeddings[0].values;
  }
}

/**
 * Builds an in-memory vector store from page-tagged chunks.
 * @param {{ text: string, page: number }[]} chunks
 */
exports.createStore = async (chunks) => {
  const docs = chunks.map(
    (chunk, i) =>
      new Document({
        pageContent: chunk.text,
        metadata: { page: chunk.page, chunkIndex: i },
      })
  );
  return MemoryVectorStore.fromDocuments(docs, new GeminiEmbeddings());
};

/**
 * Returns the most relevant chunks for a query, with their page numbers
 * and similarity scores.
 */
exports.queryStore = async (store, query, k = config.topK) => {
  const results = await store.similaritySearchWithScore(query, k);
  return results.map(([doc, score]) => ({
    text: doc.pageContent,
    page: doc.metadata.page,
    score: Number(score.toFixed(3)),
  }));
};
