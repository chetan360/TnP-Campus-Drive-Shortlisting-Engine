import React from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api";

const initialProfile = {
  tenthPercentage: "",
  twelfthPercentage: "",
  ugCgpa: "",
  pgCgpa: "",
  activeBacklogs: "0",
};

function DriveCard({ drive }) {
  return (
    <article className="readiness-drive-card">
      <div className="flex justify-between gap-3 items-start">
        <div><h4>{drive.name}</h4><p>{drive.role} &bull; {drive.package}</p></div>
        <span className="badge badge-sage">{drive.fitScore}% fit</span>
      </div>
      <p className="readiness-deadline"><i className="fa-regular fa-calendar me-1" />Apply by {drive.deadlineLabel}</p>
      {drive.gaps.length ? <div className="readiness-gaps">{drive.gaps.map((gap) => <p key={gap.label}><i className="fa-solid fa-circle-xmark" /> Needs {gap.label}: {gap.required}{gap.unit}; yours: {gap.current}{gap.unit}</p>)}</div> : <p className="readiness-match"><i className="fa-solid fa-circle-check" /> You meet every listed criterion.</p>}
      <Link className="btn btn-sm btn-outline-primary btn-pill" to={`/drives/${drive.id}/apply`}>View drive <i className="fa-solid fa-arrow-right ms-1" /></Link>
    </article>
  );
}

export default function Readiness({ activeDrives, embedded }) {
  const Heading = embedded ? "h2" : "h1";
  const [profile, setProfile] = React.useState(initialProfile);
  const [report, setReport] = React.useState(null);
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  async function evaluate(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch("/readiness/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(profile),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not evaluate your profile.");
      setReport(data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-container py-8 readiness-page">
      <section className="readiness-hero">
        <div><div className="editorial-badge"><i className="fa-solid fa-compass me-1" /> Placement Readiness Twin</div><Heading>Know your fit before the drive opens.</Heading><p>Compare your academic profile with active CampusFlow drives. Get a clear answer, exact gaps, and your next best action.</p></div>
        <div className="readiness-stat"><strong>{activeDrives}</strong><span>{activeDrives === 1 ? "active drive to explore" : "active drives to explore"}</span></div>
      </section>
      <section className="readiness-grid">
        <form className="card p-6 readiness-form" onSubmit={evaluate} aria-busy={loading}>
          <h2>Build your readiness profile</h2><p>These details are used only for this comparison and are not saved.</p>
          <div className="grid-row gutter-3">
            {[['tenthPercentage', '10th Percentage', 100], ['twelfthPercentage', '12th / Diploma Percentage', 100], ['ugCgpa', 'UG CGPA', 10], ['pgCgpa', 'PG CGPA', 10], ['activeBacklogs', 'Active Backlogs', 20]].map(([name, label, max]) => <div className="md:w-6/12" key={name}><label className="form-label" htmlFor={name}>{label}</label><input className="form-control" id={name} name={name} type="number" min="0" max={max} step={name.includes('Cgpa') || name.includes('Percentage') ? '0.01' : '1'} required value={profile[name]} onChange={(event) => setProfile({ ...profile, [name]: event.target.value })} /></div>)}
          </div>
          {error ? <p className="text-danger mt-3 mb-0" role="alert">{error}</p> : null}
          <button className="btn btn-primary btn-pill px-6 mt-5" disabled={loading} type="submit"><i className={`fa-solid ${loading ? "fa-circle-notch fa-spin" : "fa-wand-magic-sparkles"} me-1`} aria-hidden="true" />{loading ? "Checking fit..." : "Check my drive fit"}</button>
        </form>
        <aside className="readiness-note"><i className="fa-solid fa-shield-heart" /><h3>Clear, not mysterious</h3><p>CampusFlow shows every requirement it compares. It does not make placement predictions or save this profile.</p><Link to={embedded ? "/#drives" : "/drives"} preventScrollReset>Browse all drives <i className="fa-solid fa-arrow-right ms-1" /></Link></aside>
      </section>
      {report ? <section className="readiness-results">
        <div className="readiness-summary"><div><span>Eligible now</span><strong>{report.eligible.length}</strong></div><div><span>Almost eligible</span><strong>{report.almost.length}</strong></div><div><span>Not a match yet</span><strong>{report.notEligible.length}</strong></div></div>
        <div className="readiness-actions"><h2>Your next best actions</h2><ul>{report.nextActions.map((action) => <li key={action}>{action}</li>)}</ul></div>
        {[['eligible', 'Eligible now'], ['almost', 'Almost eligible'], ['notEligible', 'Explore other drives']].map(([key, title]) => report[key].length ? <div className="readiness-section" key={key}><h2>{title}</h2><div className="readiness-cards">{report[key].map((drive) => <DriveCard key={drive.id} drive={drive} />)}</div></div> : null)}
      </section> : null}
    </div>
  );
}
