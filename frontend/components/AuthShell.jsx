import React from "react";
import { Link } from "react-router-dom";

export default function AuthShell({ mode, children }) {
  const signup = mode === "signup";
  return (
    <section className="cf-auth-shell">
      <div className="cf-auth-intro">
        <div className="cf-auth-light" aria-hidden="true" />
        <div className="cf-auth-intro-content">
          <p className="cf-kicker"><span /> Coordinator workspace</p>
          <h2><span className="cf-mask"><span>{signup ? "One platform." : "Welcome back."}</span></span><span className="cf-mask"><em>{signup ? "More progress." : "Stay in flow."}</em></span></h2>
          <p>{signup ? "Create your CampusFlow account to manage drives, track applications and build your placement pipeline." : "Manage campus drives, review applications and prepare candidate shortlists in one connected workspace."}</p>
          <div className="cf-auth-workflow" aria-hidden="true">
            <span><i className="fa-solid fa-briefcase" /> <strong>Manage drives</strong></span>
            <span><i className="fa-solid fa-filter" /> <strong>Review applications</strong></span>
            <span><i className="fa-solid fa-list-check" /> <strong>Prepare shortlists</strong></span>
          </div>
        </div>
      </div>
      <div className="cf-auth-form-area">
        <div className="clerk-auth-card cf-auth-card">
          <Link to="/#home" className="clerk-close-btn" aria-label="Return to home"><i aria-hidden="true" className="fa-solid fa-xmark" /></Link>
          <Link to="/#home" className="cf-auth-brand" aria-label="CampusFlow home"><span className="cf-auth-mark"><i aria-hidden="true" className="fa-solid fa-layer-group" /></span><span>Campus<span className="cf-brand-accent">Flow</span></span></Link>
          <h1 className="clerk-title">{signup ? "Create your account" : "Sign in to CampusFlow"}</h1>
          <p className="clerk-subtitle">{signup ? "Create your coordinator account to get started." : "Sign in to your coordinator workspace."}</p>
          {children}
        </div>
      </div>
    </section>
  );
}
