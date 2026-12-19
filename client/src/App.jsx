import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  FileText,
  FileUp,
  LockKeyhole,
  MessageCircle,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

const interviewTopics = [
  "Experience & impact",
  "Projects & problem-solving",
  "Skills & role fit",
];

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
    const savedResumeId = window.localStorage.getItem("resumeChatId");
    if (!savedResumeId) return;

    setBusy(true);
    apiRequest(`/api/resumes/${savedResumeId}`)
      .then(({ resume: savedResume }) => {
        setResume(savedResume);
        setMessages(savedResume.messages.length
          ? savedResume.messages
          : []);
      })
      .catch((loadError) => {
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
      window.localStorage.setItem("resumeChatId", result.resume.id);
      setResume(result.resume);
      setMessages(result.resume.messages);
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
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
      const result = await apiRequest(`/api/resumes/${resume.id}/chat`, {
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
      await apiRequest(`/api/resumes/${resume.id}`, { method: "DELETE" });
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

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="Resume Interview home">
          <span className="brand-mark"><MessageCircle size={19} strokeWidth={2.4} /></span>
          <span>resume<span className="brand-accent">interview</span></span>
        </a>

        <button className="new-chat-button" onClick={removeResume} disabled={!resume || busy}>
          <Plus size={17} />
          <span>New conversation</span>
        </button>

        <div className="sidebar-section-label">YOUR WORKSPACE</div>
        {resume ? (
          <div className="resume-entry">
            <FileText size={17} />
            <span className="resume-entry-name" title={resume.filename}>{resume.filename}</span>
            <span className="active-dot" aria-label="Active" />
          </div>
        ) : (
          <p className="sidebar-empty">Your uploaded resume will appear here.</p>
        )}

        <div className="sidebar-bottom">
          <div className="privacy-card">
            <span className="privacy-icon"><LockKeyhole size={15} /></span>
            <div>
              <strong>Your data stays yours</strong>
              <p>Remove your resume and chat whenever you like.</p>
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
            <span className="topbar-current">{resume ? "Practice interview" : "New interview"}</span>
          </div>
          <div className="topbar-right">
            <span className="powered-label"><Sparkles size={14} /> Powered by Gemini</span>
            {resume && (
              <button className="remove-button" onClick={removeResume} disabled={busy}>
                <Trash2 size={15} /><span>Remove resume</span>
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
                Upload your resume and practice with questions tailored to your experience, one at a time.
              </p>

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
              {error && <div className="error-banner" role="alert"><X size={16} />{error}</div>}

              <div className="suggestion-intro"><span>YOUR INTERVIEW CAN COVER</span></div>
              <div className="suggestion-grid">
                {interviewTopics.map((item, index) => (
                  <div className="suggestion-card" key={item}>
                    <span className={`suggestion-number suggestion-${index + 1}`}>0{index + 1}</span>
                    <span>{item}</span>
                    <ArrowDown className="suggestion-arrow" size={15} />
                  </div>
                ))}
              </div>
              <p className="privacy-note"><LockKeyhole size={13} /> Your resume is private and can be removed at any time.</p>
            </div>
          ) : (
            <div className="chat-content">
              <div className="chat-heading">
                <div>
                  <div className="chat-overline"><span className="ready-pulse" /> INTERVIEW IN PROGRESS</div>
                  <h1>Let’s start with <span>your story.</span></h1>
                  <p className="chat-filename"><FileText size={14} /> {resume.filename}</p>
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
                  <span>Take your time. Your interviewer will ask one question at a time.</span>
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
        {dragging && resume && <div className="drop-overlay"><FileUp size={30} />Drop a new resume to start over</div>}
      </main>
    </div>
  );
}

export default App;
