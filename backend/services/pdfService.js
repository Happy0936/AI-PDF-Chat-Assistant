const pdfParse = require("pdf-parse");
const { chunkText } = require("../utils/chunkText");
const config = require("../config");

/**
 * Extracts text from a PDF page by page, so every chunk knows which page it
 * came from. This lets answers cite page numbers.
 *
 * @param {Buffer} buffer - The PDF file contents
 * @returns {Promise<{ pageCount: number, chunks: { text: string, page: number }[] }>}
 */
exports.parseAndChunk = async (buffer) => {
  const pages = [];

  // pdf-parse calls pagerender once per page; we collect each page's text
  const pagerender = async (pageData) => {
    const content = await pageData.getTextContent({ normalizeWhitespace: true });
    let lastY;
    let text = "";
    for (const item of content.items) {
      // A change in vertical position means a new line
      if (lastY !== undefined && lastY !== item.transform[5]) text += "\n";
      text += item.str;
      lastY = item.transform[5];
    }
    pages[pageData.pageIndex] = text;
    return text;
  };

  const pdfData = await pdfParse(buffer, { pagerender });

  const chunks = [];
  pages.forEach((pageText, i) => {
    for (const text of chunkText(pageText || "", {
      size: config.chunkSize,
      overlap: config.chunkOverlap,
    })) {
      chunks.push({ text, page: i + 1 });
    }
  });

  return { pageCount: pdfData.numpages, chunks };
};
