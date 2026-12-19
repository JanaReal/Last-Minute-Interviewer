import mongoose from "mongoose";
import { TechnologyInterview } from "../models/TechnologyInterview.js";
import {
  continueTechnologyInterview,
  startTechnologyInterview,
} from "../services/gemini.js";

function isValidId(id) {
  return mongoose.isValidObjectId(id);
}

function formatInterview(interview) {
  return {
    id: interview.id,
    technology: interview.technology,
    messages: interview.messages.map(({ role, content, createdAt }) => ({
      role,
      content,
      createdAt,
    })),
    createdAt: interview.createdAt,
  };
}

export async function createTechnologyInterview(req, res, next) {
  try {
    const technology = typeof req.body?.technology === "string"
      ? req.body.technology.trim()
      : "";
    if (!technology || technology.length > 80) {
      return res.status(400).json({ error: "Enter a technology name of 1–80 characters." });
    }

    const firstQuestion = await startTechnologyInterview(technology);
    const interview = await TechnologyInterview.create({
      technology,
      messages: [{
        role: "assistant",
        content: `Let's practice ${technology}. ${firstQuestion}`,
      }],
    });

    res.status(201).json({ interview: formatInterview(interview) });
  } catch (error) {
    next(error);
  }
}

export async function getTechnologyInterview(req, res, next) {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: "Invalid interview ID." });
    }

    const interview = await TechnologyInterview.findById(req.params.id);
    if (!interview) {
      return res.status(404).json({ error: "Interview not found." });
    }

    res.json({ interview: formatInterview(interview) });
  } catch (error) {
    next(error);
  }
}

export async function chatInTechnologyInterview(req, res, next) {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: "Invalid interview ID." });
    }

    const candidateResponse = typeof req.body?.response === "string"
      ? req.body.response.trim()
      : "";
    if (!candidateResponse || candidateResponse.length > 2000) {
      return res.status(400).json({ error: "Enter an interview response of 1–2000 characters." });
    }

    const interview = await TechnologyInterview.findById(req.params.id);
    if (!interview) {
      return res.status(404).json({ error: "Interview not found." });
    }

    const nextTurn = await continueTechnologyInterview(
      interview.technology,
      interview.messages,
      candidateResponse,
    );

    interview.messages.push(
      { role: "user", content: candidateResponse },
      { role: "assistant", content: nextTurn },
    );
    if (interview.messages.length > 40) {
      interview.messages.splice(0, interview.messages.length - 40);
    }
    await interview.save();

    res.json({ answer: nextTurn });
  } catch (error) {
    next(error);
  }
}

export async function deleteTechnologyInterview(req, res, next) {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: "Invalid interview ID." });
    }

    const result = await TechnologyInterview.findByIdAndDelete(req.params.id);
    if (!result) {
      return res.status(404).json({ error: "Interview not found." });
    }

    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
