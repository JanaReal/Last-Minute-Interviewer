import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Code2,
  FileText,
  FileUp,
  LockKeyhole,
  MessageCircle,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

const resumeInterviewTopics = [
  "Experience & impact",
  "Projects & problem-solving",
  "Skills & role fit",
];

const technologyInterviewTopics = [
  "Core concepts",
  "Debugging & design",
  "Real-world scenarios",
];

function interviewEndpoint(interview, action = "") {
  const collection = interview.mode === "technology" ? "interviews" : "resumes";
  return `/api/${collection}/${interview.id}${action}`;
}

function storeInterviewReference(interview) {
  window.localStorage.setItem(
    "activeInterview",
    JSON.stringify({ id: interview.id, mode: interview.mode }),
  );
  window.localStorage.removeItem("resumeChatId");
}

async function apiRequest(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || "Something went wrong. Please try again.");
  }
  return response.status === 204 ? null : response.json();
}

function App() {
  const [resume, setResume] = useState(null);
  const [interviewMode, setInterviewMode] = useState("resume");
  const [technology, setTechnology] = useState("");
  const [messages, setMessages] = useState([]);
  const [response, setResponse] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef(null);
  const chatEnd = useRef(null);
  const questionInput = useRef(null);

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  useEffect(() => {
    let savedReference;
    try {
      const savedInterview = window.localStorage.getItem("activeInterview");
      savedReference = savedInterview
        ? JSON.parse(savedInterview)
        : {
          id: window.localStorage.getItem("resumeChatId"),
          mode: "resume",
        };
    } catch {
      window.localStorage.removeItem("activeInterview");
      window.localStorage.removeItem("resumeChatId");
      setError("Saved interview data was invalid. Start a new interview.");
      return;
    }

    if (!savedReference?.id) return;
    const mode = savedReference.mode === "technology" ? "technology" : "resume";
    const endpoint = mode === "technology"
      ? `/api/interviews/${savedReference.id}`
      : `/api/resumes/${savedReference.id}`;

    setBusy(true);
    apiRequest(endpoint)
      .then((result) => {
        const savedSession = mode === "technology" ? result.interview : result.resume;
        setResume({ ...savedSession, mode });
        setInterviewMode(mode);
        if (mode === "technology") setTechnology(savedSession.technology);
        setMessages(savedSession.messages || []);
      })
      .catch((loadError) => {
        window.localStorage.removeItem("activeInterview");
        window.localStorage.removeItem("resumeChatId");
        setError(loadError.message);
      })
      .finally(() => setBusy(false));
  }, []);

  async function handleUpload(file) {
    if (!file) return;
    setError("");
    setBusy(true);

    try {
      const body = new FormData();
      body.append("resume", file);
      const result = await apiRequest("/api/resumes", { method: "POST", body });
      const session = { ...result.resume, mode: "resume" };
      storeInterviewReference(session);
      setResume(session);
      setInterviewMode("resume");
      setMessages(result.resume.messages);
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function startTechnologyInterview(event) {
    event.preventDefault();
    const topic = technology.trim();
    if (!topic || busy) return;

    setError("");
    setBusy(true);
    try {
      const result = await apiRequest("/api/interviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ technology: topic }),
      });
      const session = { ...result.interview, mode: "technology" };
      storeInterviewReference(session);
      setResume(session);
      setMessages(session.messages);
    } catch (interviewError) {
      setError(interviewError.message);
    } finally {
      setBusy(false);
    }
  }

  async function sendMessage(value = response) {
    const content = value.trim();
    if (!content || !resume || busy) return;

    setError("");
    setResponse("");
    setMessages((current) => [...current, { role: "user", content }]);
    setBusy(true);

    try {
      const result = await apiRequest(interviewEndpoint(resume, "/chat"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response: content }),
      });
      setMessages((current) => [...current, { role: "assistant", content: result.answer }]);
    } catch (chatError) {
      setError(chatError.message);
      setMessages((current) => current.slice(0, -1));
      setResponse(content);
    } finally {
      setBusy(false);
      questionInput.current?.focus();
    }
  }

  async function removeResume() {
    if (!resume || busy) return;
    setError("");
    setBusy(true);
    try {
      await apiRequest(interviewEndpoint(resume), { method: "DELETE" });
      window.localStorage.removeItem("activeInterview");
      window.localStorage.removeItem("resumeChatId");
      setResume(null);
      setMessages([]);
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setBusy(false);
    }
  }

  const dropProps = {
    onDragOver: (event) => {
      event.preventDefault();
      setDragging(true);
    },
    onDragLeave: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
    },
    onDrop: (event) => {
      event.preventDefault();
      setDragging(false);
      handleUpload(event.dataTransfer.files[0]);
    },
  };

  const sessionTitle = resume?.mode === "technology"
    ? `${resume.technology} interview`
    : resume?.filename;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="Resume Interview home">
          <span className="brand-mark"><MessageCircle size={19} strokeWidth={2.4} /></span>
          <span>resume<span className="brand-accent">interview</span></span>
        </a>

        <button className="new-chat-button" onClick={removeResume} disabled={!resume || busy}>
          <Plus size={17} />
          <span>New interview</span>
        </button>

        <div className="sidebar-section-label">YOUR WORKSPACE</div>
        {resume ? (
          <div className="resume-entry">
            {resume.mode === "technology" ? <Code2 size={17} /> : <FileText size={17} />}
            <span className="resume-entry-name" title={sessionTitle}>{sessionTitle}</span>
            <span className="active-dot" aria-label="Active" />
          </div>
        ) : (
          <p className="sidebar-empty">Your active interview will appear here.</p>
        )}

        <div className="sidebar-bottom">
          <div className="privacy-card">
            <span className="privacy-icon"><LockKeyhole size={15} /></span>
            <div>
              <strong>Your data stays yours</strong>
              <p>Sessions stay in memory and clear when the API restarts.</p>
            </div>
          </div>
          <div className="sidebar-footer">
            <span className="status-dot" />
            <span>Private workspace</span>
            <span className="footer-version">v1.0</span>
          </div>
        </div>
      </aside>

      <main className="main-panel" {...dropProps}>
        <header className="topbar">
          <div className="topbar-context">
            <span className="topbar-label">AI INTERVIEWER</span>
            <span className="topbar-divider">/</span>
            <span className="topbar-current">{resume ? sessionTitle : "New interview"}</span>
          </div>
          <div className="topbar-right">
            <span className="powered-label"><Sparkles size={14} /> Powered by Gemini</span>
            {resume && (
              <button className="remove-button" onClick={removeResume} disabled={busy}>
                <Trash2 size={15} />
                <span>{resume.mode === "technology" ? "End interview" : "Remove resume"}</span>
              </button>
            )}
          </div>
        </header>

        <section className={`conversation ${resume ? "has-resume" : ""}`}>
          {!resume ? (
            <div className="welcome-content">
              <div className="hero-eyebrow"><span className="eyebrow-line" /> YOUR PERSONAL INTERVIEW PRACTICE</div>
              <h1>Meet your <span>AI interviewer.</span></h1>
              <p className="hero-description">
                {interviewMode === "resume"
                  ? "Upload your resume for questions tailored to your experience, or choose a technology to practice without one."
                  : "Choose any programming language, framework, or technical skill. No resume needed."}
              </p>

              <div className="interview-mode-switch" role="group" aria-label="Interview type">
                <button
                  type="button"
                  aria-pressed={interviewMode === "resume"}
                  className={interviewMode === "resume" ? "selected" : ""}
                  onClick={() => setInterviewMode("resume")}
                >
                  Resume-based
                </button>
                <button
                  type="button"
                  aria-pressed={interviewMode === "technology"}
                  className={interviewMode === "technology" ? "selected" : ""}
                  onClick={() => setInterviewMode("technology")}
                >
                  Tech-only
                </button>
              </div>

              {interviewMode === "resume" ? (
                <>
                  <button
                    className={`upload-card ${dragging ? "dragging" : ""}`}
                    onClick={() => fileInput.current?.click()}
                    onDragOver={dropProps.onDragOver}
                    onDragLeave={dropProps.onDragLeave}
                    onDrop={dropProps.onDrop}
                    disabled={busy}
                    type="button"
                  >
                    <span className="upload-icon"><FileUp size={23} strokeWidth={1.8} /></span>
                    <span className="upload-title">{busy ? "Reading your resume..." : "Drop your resume here"}</span>
                    <span className="upload-subtitle">or <span className="browse-link">browse files</span> to upload</span>
                    <span className="file-types"><span>PDF</span><span>DOCX</span><span>TXT</span><i /> Up to 10 MB</span>
                  </button>
                  <input
                    ref={fileInput}
                    className="visually-hidden"
                    type="file"
                    accept=".pdf,.docx,.txt"
                    onChange={(event) => handleUpload(event.target.files[0])}
                  />
                </>
              ) : (
                <form className="technology-form" onSubmit={startTechnologyInterview}>
                  <label htmlFor="technology-name">TECHNOLOGY OR SKILL</label>
                  <div className="technology-input-wrap">
                    <Code2 size={18} />
                    <input
                      id="technology-name"
                      value={technology}
                      onChange={(event) => setTechnology(event.target.value)}
                      placeholder="e.g. React, Python, AWS"
                      maxLength={80}
                      required
                      disabled={busy}
                    />
                  </div>
                  <button type="submit" disabled={!technology.trim() || busy}>
                    {busy ? "Preparing your interview..." : "Start tech interview"}
                    {!busy && <ArrowUp size={16} />}
                  </button>
                  <p>Questions and feedback will focus only on your chosen technology.</p>
                </form>
              )}
              {error && <div className="error-banner" role="alert"><X size={16} />{error}</div>}

              <div className="suggestion-intro"><span>
                {interviewMode === "resume" ? "YOUR INTERVIEW CAN COVER" : "PRACTICE WITH QUESTIONS ABOUT"}
              </span></div>
              <div className="suggestion-grid">
                {(interviewMode === "resume" ? resumeInterviewTopics : technologyInterviewTopics).map((item, index) => (
                  <div className="suggestion-card" key={item}>
                    <span className={`suggestion-number suggestion-${index + 1}`}>0{index + 1}</span>
                    <span>{item}</span>
                    <ArrowDown className="suggestion-arrow" size={15} />
                  </div>
                ))}
              </div>
              <p className="privacy-note"><LockKeyhole size={13} />
                {interviewMode === "resume"
                  ? "Your resume stays in server memory and can be cleared at any time."
                  : "No resume required. This interview stays in memory until the API restarts."}
              </p>
            </div>
          ) : (
            <div className="chat-content">
              <div className="chat-heading">
                <div>
                  <div className="chat-overline"><span className="ready-pulse" /> INTERVIEW IN PROGRESS</div>
                  {resume.mode === "technology" ? (
                    <h1>Let’s explore <span>{resume.technology}.</span></h1>
                  ) : (
                    <h1>Let’s start with <span>your story.</span></h1>
                  )}
                  <p className="chat-filename">
                    {resume.mode === "technology" ? <Code2 size={14} /> : <FileText size={14} />}
                    {resume.mode === "technology"
                      ? ` Technology-only interview · ${resume.technology}`
                      : ` ${resume.filename}`}
                  </p>
                </div>
                <div className="chat-heading-icon"><Sparkles size={21} /></div>
              </div>

              <div className="message-list" aria-live="polite">
                {messages.map((message, index) => (
                  <div className={`message-row ${message.role}`} key={`${index}-${message.role}`}>
                    {message.role === "assistant" && (
                      <span className="assistant-avatar"><Sparkles size={15} /></span>
                    )}
                    <div className="message-content">
                      {message.role === "assistant" && <span className="message-author">AI INTERVIEWER</span>}
                      <div className={`message-bubble ${message.role}`}>
                        {message.content.split("\n").map((line, lineIndex) => {
                          const rendered = line.replace(/\*\*(.*?)\*\*/g, "$1");
                          return <p key={lineIndex}>{rendered || "\u00a0"}</p>;
                        })}
                      </div>
                    </div>
                  </div>
                ))}
                {busy && resume && (
                  <div className="message-row assistant">
                    <span className="assistant-avatar"><Sparkles size={15} /></span>
                    <div className="message-content">
                      <span className="message-author">AI INTERVIEWER</span>
                      <div className="typing-indicator"><i /><i /><i /></div>
                    </div>
                  </div>
                )}
                <div ref={chatEnd} />
              </div>

              {error && <div className="error-banner chat-error" role="alert"><X size={16} />{error}</div>}

              {messages.length === 1 && (
                <div className="interview-tip">
                  <Sparkles size={14} />
                  <span>
                    {resume.mode === "technology"
                      ? `Questions will focus on ${resume.technology}. Take your time with each answer.`
                      : "Take your time. Your interviewer will ask one question at a time."}
                  </span>
                </div>
              )}
              <form className="composer" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
                <textarea
                  ref={questionInput}
                  value={response}
                  onChange={(event) => setResponse(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="Type your answer..."
                  aria-label="Your interview response"
                  rows={1}
                  maxLength={2000}
                  disabled={busy}
                />
                <button className="send-button" type="submit" disabled={!response.trim() || busy} aria-label="Send interview response">
                  <ArrowUp size={18} />
                </button>
                <span className="composer-hint">Enter to send <i /> Shift + Enter for a new line</span>
              </form>
              <p className="chat-disclaimer">Practice interview feedback is AI-generated. Answer naturally and ask for coaching whenever you need it.</p>
            </div>
          )}
        </section>
        {dragging && resume && (
          <div className="drop-overlay">
            <FileUp size={30} />Drop a resume to switch to resume-based interviewing
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
