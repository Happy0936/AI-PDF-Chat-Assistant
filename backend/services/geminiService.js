const { GoogleGenAI } = require("@google/genai");
const config = require("../config");

const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });

// Only the most recent turns are sent, to keep prompts small
const MAX_HISTORY_TURNS = 6;

/**
 * Builds the prompt from retrieved sources, recent chat history and the question.
 */
const buildPrompt = (sources, question, history = []) => {
  const context = sources
    .map((s, i) => `[Source ${i + 1} | Page ${s.page}]\n${s.text}`)
    .join("\n\n");

  const conversation = history
    .slice(-MAX_HISTORY_TURNS)
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
    .join("\n");

  return `You are an AI PDF assistant. Answer the user's question using ONLY the
information in the context below, which was retrieved from the uploaded PDF.

Context:
${context}
${conversation ? `\nEarlier conversation (for resolving follow-up questions):\n${conversation}\n` : ""}
Question:
${question}

Instructions:
- Give a clear and concise answer. Use Markdown (lists, bold) when it helps.
- Use only information available in the context. Do not invent information.
- Mention the page numbers you used, for example "(p. 3)".
- If the answer cannot be found in the context, say:
  "The requested information is not available in the uploaded document."`;
};

/**
 * Generates an answer with Gemini from retrieved PDF sources.
 * @param {{ text: string, page: number }[]} sources
 * @param {string} question
 * @param {{ role: "user"|"assistant", content: string }[]} [history]
 * @returns {Promise<string>}
 */
exports.askGemini = async (sources, question, history) => {
  const response = await ai.models.generateContent({
    model: config.chatModel,
    contents: buildPrompt(sources, question, history),
  });
  return response.text;
};

/**
 * Same as askGemini, but yields the answer piece by piece as Gemini writes it.
 * @returns {AsyncGenerator<string>}
 */
exports.streamGemini = async function* (sources, question, history) {
  const stream = await ai.models.generateContentStream({
    model: config.chatModel,
    contents: buildPrompt(sources, question, history),
  });
  for await (const chunk of stream) {
    if (chunk.text) yield chunk.text;
  }
};

exports.buildPrompt = buildPrompt;
