import { Router } from "express";
import multer from "multer";
import {
  chatWithResume,
  deleteResume,
  getResume,
  uploadResume,
} from "../controllers/resumeController.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const extension = file.originalname.split(".").pop()?.toLowerCase();
    if (!["pdf", "docx", "txt"].includes(extension)) {
      callback(new Error("Unsupported file type. Upload a PDF, DOCX, or TXT file."));
      return;
    }
    callback(null, true);
  },
});

router.post("/", upload.single("resume"), (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ error: "Choose a resume file to upload." });
  }
  return uploadResume(req, res, next);
});
router.get("/:id", getResume);
router.post("/:id/chat", chatWithResume);
router.delete("/:id", deleteResume);

export default router;
