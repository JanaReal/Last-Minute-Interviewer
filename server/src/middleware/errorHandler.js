export function errorHandler(error, _req, res, _next) {
  console.error(error);

  if (error.name === "MulterError" && error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "File is too large. The limit is 10 MB." });
  }

  if (error.name === "MulterError") {
    return res.status(400).json({ error: error.message });
  }

  if (
    error.message?.startsWith("Unsupported file type") ||
    error.message?.startsWith("No readable text")
  ) {
    return res.status(400).json({ error: error.message });
  }

  res.status(500).json({ error: "Something went wrong. Please try again." });
}
