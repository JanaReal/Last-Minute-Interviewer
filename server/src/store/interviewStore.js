import { randomUUID } from "node:crypto";

const sessions = new Map();

function message(role, content) {
  return { role, content, createdAt: new Date() };
}

export function createResumeSession({ filename, text, summary, firstQuestion }) {
  const session = {
    id: randomUUID(),
    mode: "resume",
    filename,
    text,
    summary,
    messages: [
      message(
        "assistant",
        `I've reviewed **${filename}**. Here's a quick overview:\n\n${summary}\n\nLet's begin: ${firstQuestion}`,
      ),
    ],
    createdAt: new Date(),
  };

  sessions.set(session.id, session);
  return session;
}

export function createTechnologySession({ technology, firstQuestion }) {
  const session = {
    id: randomUUID(),
    mode: "technology",
    technology,
    messages: [message("assistant", `Let's practice ${technology}. ${firstQuestion}`)],
    createdAt: new Date(),
  };

  sessions.set(session.id, session);
  return session;
}

export function findInterviewSession(id, mode) {
  const session = sessions.get(id);
  return session?.mode === mode ? session : null;
}

export function addInterviewTurn(session, candidateResponse, interviewerResponse) {
  session.messages.push(
    message("user", candidateResponse),
    message("assistant", interviewerResponse),
  );
  if (session.messages.length > 40) {
    session.messages.splice(0, session.messages.length - 40);
  }
}

export function deleteInterviewSession(id, mode) {
  if (findInterviewSession(id, mode)) {
    return sessions.delete(id);
  }
  return false;
}
