import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import PublicSection from "../components/PublicSection";
import DriveCatalog from "./DriveCatalog";
import Readiness from "./Readiness";
import Results from "./Results";
import InterviewExperiences from "./InterviewExperiences";
import { motionPaused, scrollToSection, setMotionPaused, syncMotionPreference, systemReducesMotion } from "../motion";

const journeys = [
  { title: "Find your next opportunity", label: "For students", steps: [
    ["fa-magnifying-glass", "Discover", "Explore companies, roles and deadlines."],
    ["fa-compass", "Check your fit", "Compare your profile against drive criteria."],
    ["fa-paper-plane", "Apply", "Submit your profile for a campus drive."],
  ], to: "/#drives", action: "Explore campus drives", headline: ["Your future.", "In focus."], description: "Discover the right campus drives, understand your eligibility and move from application to shortlist. All in one connected placement platform." },
  { title: "Understand your readiness", label: "Readiness", steps: [
    ["fa-graduation-cap", "Build your profile", "Enter your academic details privately."],
    ["fa-chart-simple", "Compare your fit", "See your eligibility against current drives."],
    ["fa-bullseye", "Plan your next step", "Identify the exact gaps you can work on."],
  ], to: "/#readiness", action: "Check your readiness", headline: ["Know your fit.", "Move forward."], description: "Compare your profile with current placement requirements, understand your eligibility gaps and prepare for the next opportunity." },
  { title: "Build a better placement pipeline", label: "For coordinators", steps: [
    ["fa-briefcase", "Create a drive", "Set roles and academic eligibility."],
    ["fa-filter", "Match candidates", "Filter applications using company criteria."],
    ["fa-file-excel", "Export shortlists", "Prepare candidate lists for interviews."],
  ], action: "Coordinator workspace", headline: ["Better drives.", "Less admin."], description: "Create drives, track applications and prepare candidate shortlists with a connected coordinator workspace." },
];

const tools = [
  { icon: "fa-briefcase", title: "Campus drives", text: "Discover openings, review requirements and apply for opportunities.", to: "/#drives", action: "Find a drive" },
  { icon: "fa-compass", title: "Readiness Twin", text: "Understand exactly where your academic profile meets or misses a drive's requirements.", to: "/#readiness", action: "Check eligibility" },
  { icon: "fa-comments", title: "Interview stories", text: "Learn from real interview experiences shared by fellow students.", to: "/#stories", action: "Read experiences" },
  { icon: "fa-list-check", title: "Placement results", text: "Find published shortlists and track the outcome of campus drives.", to: "/#results", action: "View results" },
];

export default function Home({ currentUser }) {
  const [active, setActive] = React.useState(0);
  const [paused, setPaused] = React.useState(motionPaused);
  const [systemPaused, setSystemPaused] = React.useState(systemReducesMotion);
  const [search, setSearch] = React.useState("");
  const [driveSearch, setDriveSearch] = React.useState({ value: "", revision: 0 });
  const location = useLocation();
  const navigate = useNavigate();
  const root = React.useRef(null);
  const journey = journeys[active];
  const coordinatorPath = currentUser ? "/admin/dashboard" : "/auth/login";
  const advance = (offset) => setActive((current) => (current + offset + journeys.length) % journeys.length);

  React.useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = (event) => { setSystemPaused(event.matches); setPaused(syncMotionPreference()); };
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  React.useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add("cf-revealed"); observer.unobserve(entry.target); }
      });
    }, { threshold: 0.06 });
    root.current?.querySelectorAll("[data-reveal]").forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    const id = location.hash.slice(1);
    if (id) {
      const frame = requestAnimationFrame(() => scrollToSection(id));
      return () => cancelAnimationFrame(frame);
    }
  }, [location.hash]);

  function submitSearch(event) {
    event.preventDefault();
    setDriveSearch((previous) => ({ value: search.trim(), revision: previous.revision + 1 }));
    if (location.hash === "#drives") scrollToSection("drives");
    else navigate("/#drives", { preventScrollReset: true });
  }

  return (
    <div className={`cf-home ${paused ? "cf-motion-paused" : ""}`} ref={root}>
      <section className="cf-hero" id="home" data-section="home">
        <div className="cf-ambient" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/><i/></div>
        <div className="cf-shell cf-hero-grid">
          <div className="cf-hero-copy">
            <div className="cf-film-copy">
            <p className="cf-kicker"><span /> Training &amp; Placement</p>
            <h1><span className="cf-mask"><span>Your future.</span></span><span className="cf-mask"><em>In focus.</em></span></h1>
            <p className="cf-hero-description">{journeys[0].description}</p>
            <div className="cf-actions">
              <Link className="cf-button cf-button-accent" preventScrollReset to="/#drives">Explore campus drives <i aria-hidden="true" className="fa-solid fa-arrow-right" /></Link>
              <Link className="cf-button cf-button-outline" preventScrollReset to="/#readiness">Check my eligibility <i aria-hidden="true" className="fa-solid fa-arrow-right" /></Link>
            </div>
            </div>
            <form onSubmit={submitSearch} className="cf-search">
              <i className="fa-solid fa-magnifying-glass" />
              <input name="search" aria-label="Search campus drives" placeholder="Search companies or roles" value={search} onChange={(event) => setSearch(event.target.value)} />
              <button type="submit" aria-label="Search"><i className="fa-solid fa-arrow-right" /></button>
            </form>
          </div>
          <div className="cf-preview">
            <div className="cf-preview-top"><span className="cf-preview-mark"><i className="fa-solid fa-layer-group" /> CampusFlow</span><span className="cf-preview-caption">Placement journey</span></div>
            <div className="cf-preview-tabs" role="group" aria-label="Choose a placement journey">
              {journeys.map((item, index) => <button key={item.label} type="button" aria-pressed={active === index} onClick={() => setActive(index)}>{item.label}</button>)}
            </div>
            <div className="cf-preview-body" key={active} aria-live="polite">
              <h2>{journey.title}</h2>
              <ol className="cf-journey">
                {journey.steps.map(([icon, title, description]) => <li key={title}><span className="cf-journey-icon"><i className={`fa-solid ${icon}`} /></span><div><strong>{title}</strong><p>{description}</p></div><i className="fa-solid fa-chevron-right cf-journey-chevron" /></li>)}
              </ol>
              <Link to={journey.to || coordinatorPath} preventScrollReset className="cf-preview-link">{journey.action} <i className="fa-solid fa-arrow-right" /></Link>
            </div>
            <div className="cf-film-controls"><button type="button" onClick={() => advance(-1)} aria-label="Previous placement journey"><i className="fa-solid fa-arrow-left"/></button><button type="button" onClick={() => advance(1)} aria-label="Next placement journey"><i className="fa-solid fa-arrow-right"/></button><button className="cf-motion-toggle" type="button" onClick={() => setPaused(setMotionPaused(!paused))} aria-pressed={paused} disabled={systemPaused}><i className={`fa-solid ${paused ? "fa-play" : "fa-pause"}`} aria-hidden="true"/> {systemPaused ? "Reduced motion" : paused ? "Enable motion" : "Pause motion"}</button></div>
          </div>
        </div>
        <div className="cf-shell cf-hero-bottom"><a href="#explore">Explore the platform <i className="fa-solid fa-arrow-down" /></a></div>
      </section>
      <section id="explore" className="cf-explore">
        <div className="cf-shell">
          <div className="cf-section-heading" data-reveal><h2>Placement tools</h2><p>Choose where you'd like to start.</p></div>
          <div className="cf-feature-grid">
            {tools.map((item, index) => <Link to={item.to} preventScrollReset data-reveal style={{ "--reveal-delay": `${index * 90}ms` }} className="cf-feature" key={item.to}><span className="cf-feature-icon"><i aria-hidden="true" className={`fa-solid ${item.icon}`} /></span><h3>{item.title}</h3><p>{item.text}</p><span className="cf-feature-action">{item.action} <i aria-hidden="true" className="fa-solid fa-arrow-right" /></span></Link>)}
          </div>
        </div>
      </section>
      <PublicSection id="drives" path="/drives" page={DriveCatalog} expectedPage="DriveCatalog" currentUser={currentUser} pageProps={{ initialSearch: driveSearch.value, searchRevision: driveSearch.revision }} />
      <PublicSection id="readiness" path="/readiness" page={Readiness} expectedPage="Readiness" currentUser={currentUser} />
      <PublicSection id="results" path="/drives/results" page={Results} expectedPage="Results" currentUser={currentUser} />
      <PublicSection id="stories" path="/experiences" page={InterviewExperiences} expectedPage="InterviewExperiences" currentUser={currentUser} />
      <section className="cf-ai-section" id="zero-two" data-section="zero-two">
        <div className="cf-shell cf-ai-grid" data-reveal>
          <div className="cf-ai-visual" aria-hidden="true"><div className="cf-orbit cf-orbit-one"/><div className="cf-orbit cf-orbit-two"/><div className="cf-ai-core">02</div><div className="cf-ai-bubble cf-ai-bubble-top">Which drives are open?</div><div className="cf-ai-bubble cf-ai-bubble-bottom"><i className="fa-solid fa-compass" /> Ask about eligibility</div></div>
          <div><p className="cf-kicker"><span /> Your placement assistant</p><h2>Meet Zero Two.</h2><p>Get answers about campus drives, eligibility and interview experiences using CampusFlow’s placement data. Your conversation stays temporary in your browser.</p><button className="cf-button cf-button-accent" type="button" onClick={() => window.dispatchEvent(new Event("campusflow:open-chat"))}>Ask Zero Two <i aria-hidden="true" className="fa-solid fa-arrow-right" /></button></div>
        </div>
      </section>
      <section className="cf-coordinator"><div className="cf-shell cf-coordinator-inner"><div><h2>Less paperwork.<br />More placements.</h2><p>Manage campus drives, screen student applications and export candidate shortlists.</p></div><Link to={coordinatorPath} className="cf-button cf-button-dark">{currentUser ? "Open dashboard" : "Coordinator login"} <i className="fa-solid fa-arrow-right" /></Link></div></section>
    </div>
  );
}
