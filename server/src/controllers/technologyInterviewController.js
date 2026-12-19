import {
  continueTechnologyInterview,
  startTechnologyInterview,
} from "../services/gemini.js";
import {
  addInterviewTurn,
  createTechnologySession,
  deleteInterviewSession,
  findInterviewSession,
} from "../store/interviewStore.js";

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
    const interview = createTechnologySession({
      technology,
      firstQuestion,
    });

    res.status(201).json({ interview: formatInterview(interview) });
  } catch (error) {
    next(error);
  }
}

export async function getTechnologyInterview(req, res, next) {
  try {
    const interview = findInterviewSession(req.params.id, "technology");
    if (!interview) {
      return res.status(404).json({
        error: "Interview not found. In-memory sessions are cleared when the API restarts.",
      });
    }

    res.json({ interview: formatInterview(interview) });
  } catch (error) {
    next(error);
  }
}

export async function chatInTechnologyInterview(req, res, next) {
  try {
    const candidateResponse = typeof req.body?.response === "string"
      ? req.body.response.trim()
      : "";
    if (!candidateResponse || candidateResponse.length > 2000) {
      return res.status(400).json({ error: "Enter an interview response of 1–2000 characters." });
    }

    const interview = findInterviewSession(req.params.id, "technology");
    if (!interview) {
      return res.status(404).json({
        error: "Interview not found. In-memory sessions are cleared when the API restarts.",
      });
    }

    const nextTurn = await continueTechnologyInterview(
      interview.technology,
      interview.messages,
      candidateResponse,
    );

    addInterviewTurn(interview, candidateResponse, nextTurn);

    res.json({ answer: nextTurn });
  } catch (error) {
    next(error);
  }
}

export async function deleteTechnologyInterview(req, res, next) {
  try {
    if (!deleteInterviewSession(req.params.id, "technology")) {
      return res.status(404).json({ error: "Interview not found." });
    }

    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
