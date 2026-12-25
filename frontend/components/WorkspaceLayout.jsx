import React from "react";
import { Link, NavLink } from "react-router-dom";
import { apiUrl } from "../api";
import ZeroTwoChat from "./ZeroTwoChat";
import FeedbackModal from "./FeedbackModal";

export default function WorkspaceLayout({ currentUser, children }) {
  const [open, setOpen] = React.useState(false);
  const [feedbackOpen, setFeedbackOpen] = React.useState(false);
  const admin = ["tpo", "coordinator"].includes(currentUser.role);
  const links = admin ? [
    ["/admin/dashboard", "Overview", "fa-chart-pie"],
    ["/admin/drives", "Manage drives", "fa-briefcase"],
    ["/drives/new", "Create drive", "fa-plus"],
    ["/admin/manage-students", "Manage students", "fa-user-graduate"],
    ...(currentUser.role === "tpo" ? [["/admin/coordinators", "Coordinators", "fa-users"]] : []),
    ["/shortlist", "Shortlist", "fa-list-check"],
    ["/admin/feedback", "Feedback", "fa-message"],
    ["/experiences", "Interview stories", "fa-comments"],
    ["/drives/results", "Results", "fa-square-poll-vertical"],
  ] : [
    ["/drives", "Campus drives", "fa-briefcase"],
    ["/readiness", "Check eligibility", "fa-compass"],
    ["/drives/results", "Results", "fa-square-poll-vertical"],
    ["/experiences", "Interview stories", "fa-comments"],
  ];
  return <div className="workspace-layout">
    <header className="workspace-mobile-header"><Link to={admin ? "/admin/dashboard" : "/drives"} className="workspace-brand"><span><i className="fa-solid fa-layer-group" aria-hidden="true" /></span>Campus<strong>Flow</strong></Link><button type="button" aria-label="Toggle workspace navigation" aria-expanded={open} aria-controls="workspace-sidebar" onClick={() => setOpen(!open)}><i className={`fa-solid ${open ? "fa-xmark" : "fa-bars"}`} aria-hidden="true" /></button></header>
    <aside id="workspace-sidebar" className={`workspace-sidebar ${open ? "is-open" : ""}`} aria-label="Workspace navigation">
      <Link to={admin ? "/admin/dashboard" : "/drives"} className="workspace-brand" onClick={() => setOpen(false)}><span><i className="fa-solid fa-layer-group" aria-hidden="true" /></span>Campus<strong>Flow</strong></Link>
      <p className="workspace-nav-label">{admin ? "COORDINATOR WORKSPACE" : "STUDENT WORKSPACE"}</p>
      <nav>{links.map(([to, label, icon]) => <NavLink key={to} to={to} end={to === "/admin/dashboard" || to === "/drives"} className={({ isActive }) => `workspace-nav-link ${isActive ? "active" : ""}`} onClick={() => setOpen(false)}><i className={`fa-solid ${icon}`} aria-hidden="true" /><span>{label}</span></NavLink>)}<NavLink to="/auth/change-password" className={({ isActive }) => `workspace-nav-link ${isActive ? "active" : ""}`} onClick={() => setOpen(false)}><i className="fa-solid fa-key" aria-hidden="true" /> Change password</NavLink><button className="workspace-nav-link" type="button" onClick={() => { setOpen(false); window.dispatchEvent(new Event("campusflow:open-chat")); }}><i className="fa-solid fa-robot" aria-hidden="true" /> Ask Zero Two</button><button className="workspace-nav-link" type="button" onClick={() => { setOpen(false); setFeedbackOpen(true); }}><i className="fa-solid fa-pen" aria-hidden="true" /> Send feedback</button></nav>
      <div className="workspace-account"><span className="workspace-avatar">{currentUser.username?.charAt(0).toUpperCase()}</span><div><strong>{currentUser.username}</strong><small>{currentUser.role === "tpo" ? "TPO" : admin ? "Coordinator" : "Student"}</small></div><form action={apiUrl("/auth/logout")} method="POST"><button type="submit" title="Log out" aria-label="Log out"><i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" /></button></form></div>
    </aside>
    {open && <button className="workspace-overlay" aria-label="Close workspace navigation" onClick={() => setOpen(false)} />}
    <div className="workspace-main">{children}</div>
    <ZeroTwoChat />
    <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
  </div>;
}
