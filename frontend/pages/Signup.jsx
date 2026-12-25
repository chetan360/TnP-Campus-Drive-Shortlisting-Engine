import React from "react";
import { Link } from "react-router-dom";
import { apiFetch, apiUrl } from "../api";
import AuthShell from "../components/AuthShell";

export default function Signup() {
  const [username, setUsername] = React.useState("");
  const [status, setStatus] = React.useState({ state: "idle", message: "" });
  const [attempt, setAttempt] = React.useState(0);
  React.useEffect(() => {
    const value = username.trim();
    if (!value) { setStatus({ state: "idle", message: "" }); return; }
    if (value.length < 3) { setStatus({ state: "invalid", message: "Username must contain at least 3 characters." }); return; }
    const controller = new AbortController();
    setStatus({ state: "checking", message: "Checking username…" });
    const timer = window.setTimeout(async () => {
      try {
        const response = await apiFetch(`/auth/check-username?username=${encodeURIComponent(value)}`, { signal: controller.signal, cache: "no-store", headers: { Accept: "application/json" } });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Could not check username availability.");
        if (!controller.signal.aborted) setStatus({ state: data.available ? "available" : "unavailable", message: data.message });
      } catch (error) {
        if (!controller.signal.aborted) setStatus({ state: "error", message: "Could not check username availability. Please try again." });
      }
    }, 350);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [username, attempt]);
  const canSubmit = status.state === "available";
  return <AuthShell mode="signup"><form action={apiUrl("/auth/signup")} method="POST" className="needs-validation" noValidate>
    <div className="mb-4"><label className="form-label" htmlFor="fullName">Full name</label><input className="form-control" id="fullName" name="fullName" autoComplete="name" maxLength="80" required /></div>
    <div className="mb-4"><label className="form-label" htmlFor="username">Username</label><input className="form-control" id="username" name="username" minLength="3" autoComplete="username" value={username} onChange={(event) => { setUsername(event.target.value); setStatus({ state: "checking", message: "Checking username…" }); }} aria-describedby="username-status" aria-invalid={status.state === "unavailable" || status.state === "invalid"} required /><div id="username-status" className={`username-status username-status--${status.state}`} aria-live="polite">{status.message}{status.state === "error" && <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setAttempt((n) => n + 1)}>Retry</button>}</div></div>
    <div className="mb-4"><label className="form-label" htmlFor="email">College email</label><input className="form-control" id="email" name="email" type="email" autoComplete="email" placeholder="name@pccoepune.org" required /><small className="text-muted">Use your @pccoepune.org address. Email ownership is not yet verified.</small></div>
    <div className="mb-4"><label className="form-label" htmlFor="password">Password</label><input className="form-control" id="password" name="password" type="password" minLength="8" autoComplete="new-password" required /></div>
    <button className="clerk-submit-btn mt-6" type="submit" disabled={!canSubmit}>Create student account <i className="fa-solid fa-arrow-right" aria-hidden="true" /></button>
    <div className="clerk-auth-footer">Already have an account? <Link to="/auth/login">Sign in</Link></div>
  </form></AuthShell>;
}
