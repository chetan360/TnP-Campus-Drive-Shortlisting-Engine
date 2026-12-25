import React from "react";
import { apiFetch } from "../api";

const initialForm = {
  name: "",
  email: "",
  category: "General",
  rating: 5,
  message: "",
};

export default function FeedbackModal({ open, onClose }) {
  const [form, setForm] = React.useState(initialForm);
  const [state, setState] = React.useState({ loading: false, message: "", error: "" });

  React.useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  async function submit(event) {
    event.preventDefault();
    setState({ loading: true, message: "", error: "" });
    try {
      const response = await apiFetch("/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(form),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "Feedback could not be sent.");
      setForm(initialForm);
      setState({ loading: false, message: body.message, error: "" });
    } catch (error) {
      setState({ loading: false, message: "", error: error.message });
    }
  }

  return (
    <div className="feedback-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="feedback-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="feedback-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="feedback-close" type="button" aria-label="Close feedback form" onClick={onClose}>
          <i className="fa-solid fa-xmark" />
        </button>
        <div className="feedback-heading">
          <span className="feedback-icon"><i className="fa-regular fa-message" /></span>
          <div>
            <p className="eyebrow mb-1">Help improve CampusFlow</p>
            <h2 id="feedback-title">Share feedback</h2>
          </div>
        </div>
        <p className="text-muted mb-4">Tell us what worked, what did not, or what you would like to see next.</p>

        {state.message ? (
          <div className="feedback-success">
            <i className="fa-solid fa-circle-check" />
            <div><strong>Thank you!</strong><br />{state.message}</div>
          </div>
        ) : (
          <form onSubmit={submit}>
            <div className="feedback-grid">
              <label>Name <span>(optional)</span><input name="name" value={form.name} onChange={updateField} maxLength="80" placeholder="Your name" /></label>
              <label>Email <span>(optional)</span><input name="email" type="email" value={form.email} onChange={updateField} maxLength="160" placeholder="you@example.com" /></label>
            </div>
            <div className="feedback-grid">
              <label>Feedback type<select name="category" value={form.category} onChange={updateField}><option>General</option><option>Suggestion</option><option>Bug report</option></select></label>
              <label>How was your experience?<select name="rating" value={form.rating} onChange={updateField}><option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Okay</option><option value="2">2 — Needs work</option><option value="1">1 — Poor</option></select></label>
            </div>
            <label>Message<textarea name="message" value={form.message} onChange={updateField} minLength="10" maxLength="3000" required rows="5" placeholder="Please share at least 10 characters…" /></label>
            {state.error ? <p className="feedback-error" role="alert">{state.error}</p> : null}
            <button className="btn btn-primary btn-pill px-4" disabled={state.loading} type="submit">
              {state.loading ? "Sending…" : "Send feedback"} <i className="fa-solid fa-paper-plane ms-1" />
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
