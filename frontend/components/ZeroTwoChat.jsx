import React from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api";
import ChatReply from "./ChatReply";

const STORAGE_KEY = "zero-two-chat-history";
const starters = ["Which drives are open?", "What is the eligibility for current drives?", "Show interview experiences"];

function followUps(question) {
  const text = question.toLowerCase();
  if (/eligib|criteria|cgpa|backlog|qualif/.test(text)) {
    return ["Which drives are open?", "What is the deadline for current drives?", "Show interview experiences"];
  }
  if (/interview|experience|story|round/.test(text)) {
    return ["Which companies are hiring?", "What is the eligibility for current drives?", "Show more interview experiences"];
  }
  return ["What is the eligibility for current drives?", "What are the upcoming deadlines?", "Show interview experiences"];
}

function readHistory() {
  try {
    const items = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(items) ? items.filter((item) => ["user", "assistant"].includes(item?.role) && typeof item.content === "string").slice(-8).map((item, index) => ({ ...item, id: item.id || `stored-${index}` })) : [];
  } catch {
    return [];
  }
}

export default function ZeroTwoChat() {
  const [open, setOpen] = React.useState(false);
  const [history, setHistory] = React.useState(readHistory);
  const [message, setMessage] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [failure, setFailure] = React.useState(null);
  const [freshId, setFreshId] = React.useState(null);
  const messagesRef = React.useRef(null);
  const panelRef = React.useRef(null);
  const inputRef = React.useRef(null);
  const launcherRef = React.useRef(null);
  const returnFocusRef = React.useRef(null);
  const sendingRef = React.useRef(false);
  const sequence = React.useRef(0);
  const createId = () => `${Date.now()}-${sequence.current++}`;

  function openChat() {
    returnFocusRef.current = document.activeElement;
    setFreshId(null);
    setOpen(true);
  }
  function closeChat() {
    setOpen(false);
    requestAnimationFrame(() => {
      const target = returnFocusRef.current?.isConnected ? returnFocusRef.current : launcherRef.current;
      target?.focus({ preventScroll: true });
    });
  }

  React.useEffect(() => {
    window.addEventListener("campusflow:open-chat", openChat);
    return () => window.removeEventListener("campusflow:open-chat", openChat);
  }, []);
  React.useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => (window.matchMedia("(max-width: 600px)").matches ? panelRef.current : inputRef.current)?.focus({ preventScroll: true }));
    const escape = (event) => { if (event.key === "Escape" && !document.querySelector(".feedback-modal")) closeChat(); };
    window.addEventListener("keydown", escape);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("keydown", escape); };
  }, [open]);
  React.useEffect(() => {
    if (messagesRef.current) messagesRef.current.scrollTo({ top: messagesRef.current.scrollHeight, behavior: document.documentElement.dataset.cfMotion === "reduced" ? "instant" : "smooth" });
  }, [open, history, sending, failure]);

  function save(next) {
    const compact = next.slice(-8);
    setHistory(compact);
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(compact)); } catch {}
  }

  async function send(text = message, retry = false) {
    const question = text.trim();
    if (!question || sendingRef.current) return;
    sendingRef.current = true;
    const userMessage = { id: createId(), role: "user", content: question };
    const next = retry ? history : [...history, userMessage];
    if (!retry) setFreshId(userMessage.id);
    save(next);
    setMessage("");
    setFailure(null);
    setSending(true);
    try {
      const response = await apiFetch("/chat/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ message: question, history: next.slice(-6).map(({ role, content }) => ({ role, content })) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.answer !== "string" || !data.answer.trim()) throw new Error(data.error || "Zero Two couldn't respond right now.");
      const answer = { id: createId(), role: "assistant", content: data.answer, sources: Array.isArray(data.sources) ? data.sources : [], suggestions: followUps(question) };
      setFreshId(answer.id);
      save([...next, answer]);
    } catch (error) {
      setFailure({ question, message: error.message || "Zero Two is unavailable right now." });
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  return (
    <aside className="zero-two" aria-label="Placement assistant">
      {open && (
        <div className="zero-two-panel" id="zero-two-chat-panel" ref={panelRef} tabIndex={-1} role="dialog" aria-labelledby="zero-two-chat-title">
          <header className="zero-two-header">
            <div><span className="zero-two-avatar">02</span><div><strong id="zero-two-chat-title">Zero Two</strong><small>CampusFlow assistant</small></div></div>
            <div className="zero-two-header-actions">
              <button type="button" disabled={sending || !history.length} onClick={() => { save([]); setFailure(null); setFreshId(null); inputRef.current?.focus(); }} aria-label="Clear conversation" title="Clear conversation"><i className="fa-solid fa-trash-can" aria-hidden="true" /></button>
              <button type="button" onClick={closeChat} aria-label="Close Zero Two"><i className="fa-solid fa-xmark" aria-hidden="true" /></button>
            </div>
          </header>
          <div className="zero-two-messages" ref={messagesRef} role="log" aria-label="Conversation" aria-live="polite" aria-relevant="additions text">
            {!history.length && <div className="zero-two-welcome"><p>Ask me about campus drives, eligibility, and interview stories.</p><div>{starters.map((starter) => <button key={starter} type="button" onClick={() => send(starter)} disabled={sending}>{starter}</button>)}</div></div>}
            {history.map((item, index) => <div className={`zero-two-message ${item.role} ${item.id === freshId ? "zero-two-message-new" : ""}`} key={item.id}>
              <span className="sr-only">{item.role === "user" ? "You: " : "Zero Two: "}</span>
              {item.role === "assistant" ? <ChatReply text={item.content} /> : <p>{item.content}</p>}
              {item.sources?.length ? <div className="zero-two-sources">{item.sources.map((source) => <Link key={source.url} to={source.url}>Source: {source.title}</Link>)}</div> : null}
              {index === history.length - 1 && item.role === "assistant" && item.suggestions?.length ? <div className="zero-two-follow-ups">{item.suggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => send(suggestion)} disabled={sending}>{suggestion}</button>)}</div> : null}
            </div>)}
            {sending && <div className="zero-two-message assistant zero-two-thinking" role="status"><span className="zero-two-dots" aria-hidden="true"><i/><i/><i/></span><span>Thinking…</span></div>}
            {failure && !sending && <div className="zero-two-error" role="alert"><p>{failure.message}</p><button type="button" onClick={() => send(failure.question, true)}><i className="fa-solid fa-arrow-rotate-right" aria-hidden="true"/> Retry question</button></div>}
          </div>
          <form className="zero-two-form" onSubmit={(event) => { event.preventDefault(); send(); }}>
            <input ref={inputRef} value={message} onChange={(event) => setMessage(event.target.value)} maxLength="800" placeholder="Ask Zero Two..." aria-label="Ask Zero Two" />
            <button type="submit" disabled={sending || !message.trim()} aria-label="Send message"><i className="fa-solid fa-arrow-up" aria-hidden="true" /></button>
          </form>
          <footer>Chat is temporary and stays in this browser tab.</footer>
        </div>
      )}
      <button className="zero-two-launcher" ref={launcherRef} type="button" onClick={open ? closeChat : openChat} aria-expanded={open} aria-controls={open ? "zero-two-chat-panel" : undefined} aria-label={open ? "Close Zero Two chatbot" : "Open Zero Two chatbot"}>
        <span>02</span><small>{open ? "Close chat" : "Ask Zero Two"}</small>
      </button>
    </aside>
  );
}
