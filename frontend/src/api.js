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

export const deleteDocument = (documentId) =>
  request(`/chat/${documentId}`, { method: "DELETE" }).catch(() => {});
