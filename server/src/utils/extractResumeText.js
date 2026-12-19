import mammoth from "mammoth";
import pdf from "pdf-parse";

const MAX_TEXT_LENGTH = 100000;

export async function extractResumeText(file) {
  const extension = file.originalname.split(".").pop()?.toLowerCase();
  let text;

  if (extension === "pdf") {
    const result = await pdf(file.buffer);
    text = result.text;
  } else if (extension === "docx") {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    text = result.value;
  } else if (extension === "txt") {
    text = file.buffer.toString("utf8");
  } else {
    throw new Error("Unsupported file type. Upload a PDF, DOCX, or TXT file.");
  }

  const normalized = text.replace(/\u0000/g, "").trim();
  if (!normalized) {
    throw new Error("No readable text was found. Try a text-based PDF or DOCX file.");
  }

  return normalized.slice(0, MAX_TEXT_LENGTH);
}
