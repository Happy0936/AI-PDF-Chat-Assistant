const express = require("express");
const multer = require("multer");
const config = require("../config");
const chatController = require("../controllers/chatController");

const router = express.Router();

// Keep uploads in memory: the PDF is parsed right away and never written to disk,
// so uploaded documents can't pile up or be exposed by the server.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxFileSizeMb * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const isPdf =
      file.mimetype === "application/pdf" || file.originalname.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      const err = new Error("Only PDF files are allowed.");
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

// multipart/form-data with a "pdf" file field
router.post("/upload", upload.single("pdf"), chatController.uploadPDF);

// JSON: { documentId, question, history? }
router.post("/ask", chatController.askQuestion);

// Same body, but the answer is streamed as it is written
router.post("/ask/stream", chatController.askQuestionStream);

router.delete("/:documentId", chatController.deleteDocument);

module.exports = router;
