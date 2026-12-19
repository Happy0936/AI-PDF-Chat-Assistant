/**
 * Splits text into overlapping chunks that try to end on a natural boundary
 * (paragraph, sentence, or word) instead of cutting words in half.
 * Overlap keeps context that sits on the border of two chunks searchable.
 *
 * @param {string} text - The text to split
 * @param {object} [options]
 * @param {number} [options.size=1000] - Maximum characters per chunk
 * @param {number} [options.overlap=200] - Characters shared between neighbouring chunks
 * @returns {string[]} - Array of trimmed, non-empty chunks
 */
exports.chunkText = (text, { size = 1000, overlap = 200 } = {}) => {
  if (!text) return [];
  if (overlap >= size) overlap = Math.floor(size / 5);

  const clean = text.replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  const chunks = [];
  let start = 0;

  while (start < clean.length) {
    let end = Math.min(start + size, clean.length);

    if (end < clean.length) {
      // Look for the best break point in the second half of the window
      const window = clean.slice(start, end);
      const minBreak = Math.floor(size / 2);
      const breaks = ["\n\n", ". ", "? ", "! ", "\n", " "];
      for (const sep of breaks) {
        const idx = window.lastIndexOf(sep);
        if (idx >= minBreak) {
          end = start + idx + sep.length;
          break;
        }
      }
    }

    const chunk = clean.slice(start, end).trim();
    if (chunk) chunks.push(chunk);

    if (end >= clean.length) break;
    // Step back for overlap, then move forward to the start of a word
    let next = Math.max(end - overlap, start + 1);
    if (overlap > 0 && /\S/.test(clean[next - 1] || "")) {
      const space = clean.indexOf(" ", next);
      if (space !== -1 && space < end) next = space + 1;
    }
    start = next;
  }

  return chunks;
};
