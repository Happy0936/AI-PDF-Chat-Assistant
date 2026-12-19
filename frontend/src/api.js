// In development, Vite proxies /api to the backend (see vite.config.js).
// For a deployed backend, set VITE_API_URL, e.g. https://my-api.example.com
const API_URL = import.meta.env.VITE_API_URL || "";

const request = async (path, options) => {
  let response;
  try {
    response = await fetch(`${API_URL}/api${path}`, options);
  } catch {
    throw new Error("Cannot reach the server. Is the backend running?");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
};

export const uploadPdf = (file) => {
  const formData = new FormData();
  formData.append("pdf", file);
  return request("/chat/upload", { method: "POST", body: formData });
};

export const askQuestion = (documentId, question, history) =>
  request("/chat/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ documentId, question, history }),
  });

/**
 * Asks a question and receives the answer piece by piece.
 * The server sends one JSON event per line (see backend chatController).
 * @param {object} handlers - { onSources(sources), onToken(text) }
 * @param {AbortSignal} [signal] - lets the caller stop the answer early
 */
export const askQuestionStream = async (documentId, question, history, handlers, signal) => {
  let response;
  try {
    response = await fetch(`${API_URL}/api/chat/ask/stream`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ documentId, question, history }),
      signal,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new Error("Cannot reach the server. Is the backend running?", { cause: err });
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || `Request failed (${response.status})`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const handleLine = (line) => {
    if (!line.trim()) return;
    const event = JSON.parse(line);
    if (event.type === "sources") handlers.onSources?.(event.sources);
    else if (event.type === "token") handlers.onToken?.(event.text);
    else if (event.type === "error") throw new Error(event.error);
  };

  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop(); // keep any incomplete line for the next read
    lines.forEach(handleLine);
  }
  handleLine(buffer);
};

export const deleteDocument = (documentId) =>
  request(`/chat/${documentId}`, { method: "DELETE" }).catch(() => {});
