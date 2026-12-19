const express = require("express");
const cors = require("cors");
const multer = require("multer");
const config = require("./config");
const chatRoutes = require("./routes/chatRoutes");

if (!config.geminiApiKey) {
  console.error("Missing GEMINI_API_KEY. Copy backend/.env.example to backend/.env and add your key.");
  process.exit(1);
}

const app = express();

app.use(cors({ origin: config.corsOrigins }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.use("/api/chat", chatRoutes);

app.use((req, res) => res.status(404).json({ error: "Not found" }));

// Central error handler: turns upload and API errors into clean JSON responses
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? `File is too large. Maximum size is ${config.maxFileSizeMb} MB.`
        : err.message;
    return res.status(400).json({ error: message });
  }

  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({
    error: status === 500 ? "Something went wrong while processing your request." : err.message,
  });
});

app.listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`);
});
