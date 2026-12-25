import React from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { apiUrl } from "../api";
import FeedbackModal from "./FeedbackModal";
import { scrollToSection } from "../motion";

export default function Navbar({ currentUser, isHome }) {
  const [open, setOpen] = React.useState(false);
  const [feedbackOpen, setFeedbackOpen] = React.useState(false);
  const [activeSection, setActiveSection] = React.useState("home");
  const navRef = React.useRef(null);
  const toggleRef = React.useRef(null);
  const location = useLocation();
  React.useLayoutEffect(() => {
    if (open || !navRef.current) return;
    const nav = navRef.current;
    const update = () => document.documentElement.style.setProperty("--cf-nav-height", `${Math.ceil(nav.getBoundingClientRect().height)}px`);
    update();
    if (!("ResizeObserver" in window)) return;
    const observer = new ResizeObserver(update);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [open, currentUser]);
  React.useEffect(() => {
    if (!open) return;
    const closeOutside = (event) => { if (!navRef.current?.contains(event.target)) setOpen(false); };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") { setOpen(false); toggleRef.current?.focus(); }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);
  React.useEffect(() => {
    if (!isHome) return;
    let frame = 0;
    function update() {
      const sections = [...document.querySelectorAll("[data-section]")];
      const height = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--cf-nav-height")) || 76;
      const position = height + 24;
      const active = [...sections].reverse().find((section) => section.getBoundingClientRect().top <= position);
      setActiveSection(active?.dataset.section || "home");
    }
    function onScroll() { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); }
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, [isHome]);

  const links = [["home", "Home", "/"], ["drives", "Campus Drives", "/drives"], ["readiness", "Readiness", "/readiness"], ["results", "Results", "/drives/results"], ["stories", "Interview Stories", "/experiences"], ["zero-two", "Zero Two", null]];
  function sectionLink(id, label, path) {
    const active = isHome ? activeSection === id : location.pathname === path;
    return <li className="nav-item" key={id}><Link className={`nav-link ${active ? "active" : ""}`} aria-current={active ? "location" : undefined} to={`/#${id}`} preventScrollReset onClick={() => { setOpen(false); if (isHome && location.hash === `#${id}`) requestAnimationFrame(() => scrollToSection(id)); }}>{label}</Link></li>;
  }
  return (
    <>
    <a className="cf-skip-link" href="#main-content">Skip to main content</a>
    <nav aria-label="Main navigation" ref={navRef} className={`navbar navbar-expand-lg lampzi-navbar cf-navbar sticky top-0 z-50 ${currentUser?.role === "coordinator" ? "cf-navbar-admin" : ""}`}>
      <div className="page-container">
        <Link className="navbar-brand" to="/">
          <span className="brand-icon">
            <i className="fa-solid fa-layer-group"></i>
          </span>
          <span>Campus<span className="cf-brand-accent">Flow</span></span>
        </Link>

        <button
          ref={toggleRef}
          className="navbar-toggler border-0"
          type="button"
          onClick={() => setOpen(!open)}
          aria-controls="navbarMain"
          aria-expanded={open}
          aria-label="Toggle navigation"
        >
          <i className={`fa-solid ${open ? "fa-xmark" : "fa-bars"} text-dark`}></i>
        </button>

        <div
          className={`${open ? "cf-menu-open" : ""} navbar-collapse cf-nav-menu`}
          id="navbarMain"
        >
          <ul className="navbar-nav mx-auto mb-2 lg:mb-0">
            {links.map(([id, label, path]) => sectionLink(id, label, path))}
            <li className="nav-item">
              <button
                className="nav-link nav-feedback"
                type="button"
                onClick={() => { setOpen(false); setFeedbackOpen(true); }}
              >
                <i className="fa-regular fa-message me-1"></i> Feedback
              </button>
            </li>
          </ul>

          <ul className="navbar-nav ms-auto items-center">
            {currentUser ? (
              <>
                <li className="nav-item me-4">
                  <div className="user-profile-badge">
                    <div className="avatar-circle">
                      {currentUser.username.charAt(0).toUpperCase()}
                    </div>
                    <span>{currentUser.username}</span>
                  </div>
                </li>
                <li className="nav-item">
                  <form
                    action={apiUrl("/auth/logout")}
                    method="POST"
                    className="inline"
                  >
                    <button
                      className="btn btn-sm btn-outline-secondary btn-pill px-4"
                      type="submit"
                    >
                      <i className="fa-solid fa-right-from-bracket me-1"></i>{" "}
                      Logout
                    </button>
                  </form>
                </li>
              </>
            ) : (
              <>
                <li className="nav-item me-2">
                  <Link
                    className="btn btn-sm btn-outline-primary btn-pill px-4"
                    to="/auth/login"
                  >
                    Login
                  </Link>
                </li>
                <li className="nav-item">
                  <Link
                    className="btn btn-sm btn-primary btn-pill px-4"
                    to="/auth/signup"
                  >
                    Sign Up
                  </Link>
                </li>
              </>
            )}
          </ul>
        </div>
      </div>
      {currentUser?.role === "coordinator" && <div className="cf-workspace-bar"><div className="cf-workspace-inner">
        <span className="cf-workspace-label"><i className="fa-solid fa-layer-group" aria-hidden="true" /> Coordinator workspace</span>
        <NavLink to="/admin/dashboard" end><i className="fa-solid fa-gauge-high" aria-hidden="true" /> Dashboard</NavLink>
        <NavLink to="/drives/new"><i className="fa-solid fa-plus" aria-hidden="true" /> Create drive</NavLink>
        <NavLink to="/shortlist"><i className="fa-solid fa-filter" aria-hidden="true" /> Shortlist</NavLink>
      </div></div>}
    </nav>
    <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </>
  );
}
