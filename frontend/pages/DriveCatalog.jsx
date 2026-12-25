import React from "react";
import { Link } from "react-router-dom";

const expired = (drive) => new Date(drive.deadline) < new Date();
const formatDeadline = (date) => date && !Number.isNaN(new Date(date).getTime())
  ? new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Not specified";
const criteriaValue = (value, suffix = "") => value == null ? "—" : value + suffix;

export default function DriveCatalog({ companies = [], currentUser, embedded, initialSearch, searchRevision }) {
  const [search, setSearch] = React.useState(initialSearch ?? new URLSearchParams(location.search).get("search") ?? "");
  const [status, setStatus] = React.useState("all");
  const [sort, setSort] = React.useState("deadline");
  const [page, setPage] = React.useState(1);
  const gridRef = React.useRef(null);
  React.useEffect(() => {
    const grid = gridRef.current;
    if (!grid || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { grid.classList.add("cf-cards-revealed"); observer.disconnect(); }
    }, { threshold: 0.08 });
    observer.observe(grid);
    return () => observer.disconnect();
  }, []);
  React.useEffect(() => {
    if (initialSearch !== undefined) { setSearch(initialSearch); setStatus("all"); }
  }, [initialSearch, searchRevision]);
  const Heading = embedded ? "h2" : "h1";
  const openCount = companies.filter((drive) => !expired(drive)).length;
  const visible = companies.filter((drive) =>
    [drive.name, drive.role, drive.package].join(" ").toLowerCase().includes(search.trim().toLowerCase()) &&
    (status === "all" || (status === "closed" ? expired(drive) : !expired(drive)))
  ).sort((a, b) => sort === "name" ? (a.name || "").localeCompare(b.name || "") :
    Number(expired(a)) - Number(expired(b)) || new Date(a.deadline) - new Date(b.deadline));
  React.useEffect(() => setPage(1), [search, status, sort]);
  const totalPages = Math.max(1, Math.ceil(visible.length / 9));
  const safePage = Math.min(page, totalPages);
  function reset() { setSearch(""); setStatus("all"); setSort("deadline"); }
  return (
    <div className="page-container cf-drive-catalog py-12">
      <header className="cf-catalog-heading">
        <div>
          <Heading className="display-5 font-bold">Find your next drive.</Heading>
          <p>Compare roles, academic requirements and deadlines before applying.</p>
        </div>
        <Link to="/#readiness" preventScrollReset className="btn btn-outline-primary"><i className="fa-solid fa-compass" aria-hidden="true" /> Check my eligibility</Link>
      </header>
      <div className="cf-catalog-toolbar">
        <label className="cf-catalog-search">
          <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
          <input type="search" aria-label="Search drives" placeholder="Company, role or package" value={search} onChange={(event) => setSearch(event.target.value)} />
          {search && <button type="button" aria-label="Clear search" onClick={() => setSearch("")}><i className="fa-solid fa-xmark" aria-hidden="true" /></button>}
        </label>
        <div className="cf-filter-group" role="group" aria-label="Filter drives by status">
          {[["all", "All", companies.length], ["open", "Open", openCount], ["closed", "Closed", companies.length - openCount]].map(([value, label, count]) =>
            <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)}>{label} <span>{count}</span></button>
          )}
        </div>
        <label className="cf-catalog-sort">Sort by <select value={sort} onChange={(event) => setSort(event.target.value)}><option value="deadline">Open &amp; closing soon</option><option value="name">Company A–Z</option></select></label>
      </div>
      <p className="cf-result-count" aria-live="polite">Showing {visible.length} of {companies.length} {companies.length === 1 ? "drive" : "drives"}</p>
      <div className="cf-drive-grid" ref={gridRef}>
        {(embedded ? visible.slice(0, 3) : visible.slice((safePage - 1) * 9, safePage * 9)).map((company) => {
          const isExpired = expired(company);
          const criteria = company.criteria || {};
          return <article className="cf-drive-card" key={company._id}>
            <div className="cf-drive-card-top">
              <span className="cf-company-mark" aria-hidden="true">{(company.name || "Drive").split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase()}</span>
              <span className={`cf-drive-status ${isExpired ? "is-closed" : ""}`}><span />{isExpired ? "Closed" : "Open"}</span>
            </div>
            <h3>{company.name}</h3>
            <p className="cf-drive-role">{company.role}</p>
            {company.description && <p className="cf-drive-description">{company.description}</p>}
            <div className="cf-drive-meta">
              <div><span>Package</span><strong>{company.package || "Not specified"}</strong></div>
              <div><span>Apply by</span><strong>{formatDeadline(company.deadline)}</strong></div>
            </div>
            <div className="cf-drive-criteria">
              <h4>Minimum eligibility</h4>
              <dl><div><dt>10th / 12th</dt><dd>{criteriaValue(criteria.minTenthPercentage, "%")} / {criteriaValue(criteria.minTwelfthPercentage, "%")}</dd></div>
              <div><dt>UG / PG CGPA</dt><dd>{criteriaValue(criteria.minUgCgpa)} / {criteriaValue(criteria.minPgCgpa)}</dd></div>
              <div><dt>Backlogs allowed</dt><dd>{criteriaValue(criteria.maxBacklogs)}</dd></div></dl>
            </div>
            <div className="cf-drive-actions">
              {isExpired ? <button className="btn btn-outline-secondary" disabled>Applications closed</button> : <Link className="btn btn-primary" to={`/drives/${company._id}/apply`}>Apply now <i className="fa-solid fa-arrow-right" aria-hidden="true" /></Link>}
              {["tpo", "coordinator"].includes(currentUser?.role) && <Link className="btn btn-outline-primary" to={`/drives/${company._id}/shortlist`}>Shortlist candidates</Link>}
            </div>
          </article>;
        })}
        {!visible.length && <div className="cf-empty-state">
          <span className="icon-bubble"><i className={`fa-solid ${companies.length ? "fa-magnifying-glass" : "fa-briefcase"}`} aria-hidden="true" /></span>
          <h3>{companies.length ? "No matching drives" : "No campus drives published yet"}</h3>
          <p>{companies.length ? "Try a different search or reset your filters." : "Check back when your placement cell announces new opportunities."}</p>
          {companies.length ? <button type="button" className="btn btn-outline-primary" onClick={reset}>Reset filters</button> : currentUser && <Link to="/drives/new" className="btn btn-primary">Create a drive</Link>}
        </div>}
      </div>
      {embedded && visible.length > 3 && <div className="workspace-preview-link"><Link to={`/drives${search ? `?search=${encodeURIComponent(search)}` : ""}`} className="btn btn-outline-primary">View all drives</Link></div>}
      {!embedded && totalPages > 1 && <nav className="cf-feedback-pagination" aria-label="Drive pages"><button type="button" className="btn btn-outline-primary btn-sm" disabled={safePage === 1} onClick={() => setPage(safePage - 1)}>Previous</button><span>Page {safePage} of {totalPages}</span><button type="button" className="btn btn-outline-primary btn-sm" disabled={safePage === totalPages} onClick={() => setPage(safePage + 1)}>Next</button></nav>}
    </div>
  );
}
