import mongoose from "mongoose";
import { Resume } from "../models/Resume.js";
import {
  continueInterview,
  startInterview,
  summarizeResume,
} from "../services/gemini.js";
import { extractResumeText } from "../utils/extractResumeText.js";

function isValidId(id) {
  return mongoose.isValidObjectId(id);
}

export async function uploadResume(req, res, next) {
  try {
    const text = await extractResumeText(req.file);
    const summary = await summarizeResume(text);
    const firstQuestion = await startInterview(text, summary);
    const openingMessage = `I've reviewed **${req.file.originalname}**. Here's a quick overview:\n\n${summary}\n\nLet's begin: ${firstQuestion}`;
    const resume = await Resume.create({
      filename: req.file.originalname,
      text,
      summary,
      messages: [{ role: "assistant", content: openingMessage }],
    });

    res.status(201).json({
      resume: {
        id: resume.id,
        filename: resume.filename,
        summary: resume.summary,
        messages: resume.messages.map(({ role, content, createdAt }) => ({
          role,
          content,
          createdAt,
        })),
        createdAt: resume.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getResume(req, res, next) {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: "Invalid resume ID." });
    }

    const resume = await Resume.findById(req.params.id);
    if (!resume) {
      return res.status(404).json({ error: "Resume not found." });
    }

    if (!resume.messages.length) {
      const firstQuestion = await startInterview(resume.text, resume.summary);
      resume.messages.push({
        role: "assistant",
        content: `I've reviewed **${resume.filename}**. Here's a quick overview:\n\n${resume.summary}\n\nLet's begin: ${firstQuestion}`,
      });
      await resume.save();
    }

    res.json({
      resume: {
        id: resume.id,
        filename: resume.filename,
        summary: resume.summary,
        messages: resume.messages.map(({ role, content, createdAt }) => ({
          role,
          content,
          createdAt,
        })),
        createdAt: resume.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function chatWithResume(req, res, next) {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: "Invalid resume ID." });
    }

    const candidateResponse = typeof req.body.response === "string" ? req.body.response.trim() : "";
    if (!candidateResponse || candidateResponse.length > 2000) {
      return res.status(400).json({ error: "Enter an interview response of 1–2000 characters." });
    }

    const resume = await Resume.findById(req.params.id);
    if (!resume) {
      return res.status(404).json({ error: "Resume not found." });
    }

    const nextTurn = await continueInterview(
      resume.text,
      resume.summary,
      resume.messages,
      candidateResponse,
    );

    resume.messages.push(
      { role: "user", content: candidateResponse },
      { role: "assistant", content: nextTurn },
    );
    if (resume.messages.length > 40) {
      resume.messages.splice(0, resume.messages.length - 40);
    }
    await resume.save();

    res.json({ answer: nextTurn });
  } catch (error) {
    next(error);
  }
}

export async function deleteResume(req, res, next) {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: "Invalid resume ID." });
    }

    const result = await Resume.findByIdAndDelete(req.params.id);
    if (!result) {
      return res.status(404).json({ error: "Resume not found." });
    }

    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
