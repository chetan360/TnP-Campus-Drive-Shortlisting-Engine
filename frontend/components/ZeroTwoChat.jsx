import React from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api";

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
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "[]");
  } catch (_) {
    return [];
  }
}

export default function ZeroTwoChat() {
  const [open, setOpen] = React.useState(false);
  const [history, setHistory] = React.useState([]);
  const [message, setMessage] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const messagesRef = React.useRef(null);

  React.useEffect(() => setHistory(readHistory()), []);
  React.useEffect(() => {
    messagesRef.current?.scrollTo({ top: messagesRef.current.scrollHeight, behavior: "smooth" });
  }, [history, sending]);

  function save(next) {
    const compact = next.slice(-8);
    setHistory(compact);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
  }

  async function send(text = message) {
    const question = text.trim();
    if (!question || sending) return;
    const next = [...history, { role: "user", content: question }];
    save(next);
    setMessage("");
    setSending(true);
    try {
      const response = await apiFetch("/chat/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ message: question, history: next.slice(-6) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Zero Two is unavailable right now.");
      save([...next, { role: "assistant", content: data.answer, sources: data.sources || [], suggestions: followUps(question) }]);
    } catch (error) {
      save([...next, { role: "assistant", content: error.message || "Zero Two is unavailable right now.", sources: [], suggestions: starters }]);
    } finally {
      setSending(false);
    }
  }

  return (
    <aside className="zero-two" aria-live="polite">
      {open ? (
        <div className="zero-two-panel">
          <header className="zero-two-header">
            <div><span className="zero-two-avatar">02</span><div><strong>Zero Two</strong><small>CampusFlow assistant</small></div></div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close Zero Two">×</button>
          </header>
          <div className="zero-two-messages" ref={messagesRef}>
            {!history.length ? <div className="zero-two-welcome"><p>Ask me about campus drives, eligibility, and interview stories.</p><div>{starters.map((starter) => <button key={starter} type="button" onClick={() => send(starter)}>{starter}</button>)}</div></div> : null}
            {history.map((item, index) => <div className={`zero-two-message ${item.role}`} key={`${item.role}-${index}`}>
              <p>{item.content}</p>
              {item.sources?.length ? <div className="zero-two-sources">{item.sources.map((source) => <Link key={source.url} to={source.url}>Source: {source.title}</Link>)}</div> : null}
              {item.role === "assistant" && item.suggestions?.length ? <div className="zero-two-follow-ups">{item.suggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => send(suggestion)}>{suggestion}</button>)}</div> : null}
            </div>)}
            {sending ? <div className="zero-two-message assistant"><p>Zero Two is thinking…</p></div> : null}
          </div>
          <form className="zero-two-form" onSubmit={(event) => { event.preventDefault(); send(); }}>
            <input value={message} onChange={(event) => setMessage(event.target.value)} maxLength="800" placeholder="Ask Zero Two..." aria-label="Ask Zero Two" />
            <button type="submit" disabled={sending || !message.trim()} aria-label="Send message"><i className="fa-solid fa-arrow-up" /></button>
          </form>
          <footer>Chat is temporary and stays in this browser tab.</footer>
        </div>
      ) : null}
      <button className="zero-two-launcher" type="button" onClick={() => setOpen(true)} aria-label="Open Zero Two chatbot">
        <span>02</span><small>Ask Zero Two</small>
      </button>
    </aside>
  );
}
