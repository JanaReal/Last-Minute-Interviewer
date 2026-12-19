import {
  continueInterview,
  startInterview,
  summarizeResume,
} from "../services/gemini.js";
import {
  addInterviewTurn,
  createResumeSession,
  deleteInterviewSession,
  findInterviewSession,
} from "../store/interviewStore.js";
import { extractResumeText } from "../utils/extractResumeText.js";

export async function uploadResume(req, res, next) {
  try {
    const text = await extractResumeText(req.file);
    const summary = await summarizeResume(text);
    const firstQuestion = await startInterview(text, summary);
    const resume = createResumeSession({
      filename: req.file.originalname,
      text,
      summary,
      firstQuestion,
    });

    res.status(201).json({
      resume: {
        id: resume.id,
        filename: resume.filename,
        summary: resume.summary,
        messages: resume.messages,
        createdAt: resume.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getResume(req, res, next) {
  try {
    const resume = findInterviewSession(req.params.id, "resume");
    if (!resume) {
      return res.status(404).json({
        error: "Interview not found. In-memory sessions are cleared when the API restarts.",
      });
    }

    res.json({
      resume: {
        id: resume.id,
        filename: resume.filename,
        summary: resume.summary,
        messages: resume.messages,
        createdAt: resume.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function chatWithResume(req, res, next) {
  try {
    const candidateResponse = typeof req.body?.response === "string"
      ? req.body.response.trim()
      : "";
    if (!candidateResponse || candidateResponse.length > 2000) {
      return res.status(400).json({ error: "Enter an interview response of 1–2000 characters." });
    }

    const resume = findInterviewSession(req.params.id, "resume");
    if (!resume) {
      return res.status(404).json({
        error: "Interview not found. In-memory sessions are cleared when the API restarts.",
      });
    }

    const nextTurn = await continueInterview(
      resume.text,
      resume.summary,
      resume.messages,
      candidateResponse,
    );

    addInterviewTurn(resume, candidateResponse, nextTurn);

    res.json({ answer: nextTurn });
  } catch (error) {
    next(error);
  }
}

export async function deleteResume(req, res, next) {
  try {
    if (!deleteInterviewSession(req.params.id, "resume")) {
      return res.status(404).json({ error: "Interview not found." });
    }

    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
