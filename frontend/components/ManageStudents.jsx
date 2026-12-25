import React from "react";
import { apiFetch } from "../api";

export default function ManageStudents() {
  const [query, setQuery] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [revision, setRevision] = React.useState(0);
  const [data, setData] = React.useState(null);
  const [error, setError] = React.useState("");
  const [editing, setEditing] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  React.useEffect(() => {
    const controller = new AbortController();
    setData(null); setError("");
    apiFetch(`/admin/students?page=${page}&search=${encodeURIComponent(query)}`, { signal: controller.signal, headers: { Accept: "application/json" } })
      .then(async (response) => { const body = await response.json(); if (!response.ok) throw new Error(body.message || body.error || "Could not load students."); return body; })
      .then((body) => setData(body))
      .catch((err) => { if (err.name !== "AbortError") setError(err.message); });
    return () => controller.abort();
  }, [page, query, revision]);
  async function save(event) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const response = await apiFetch(`/admin/students/${editing._id}`, { method: "PATCH", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ name: editing.name, branch: editing.branch }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Could not update student.");
      setEditing(null); setRevision((n) => n + 1);
    } catch (err) { setError(err.message); } finally { setSaving(false); }
  }
  async function remove(student) {
    if (!window.confirm(`Delete the profile and application history for ${student.name}? Their login account will remain.`)) return;
    setError("");
    try {
      const response = await apiFetch(`/admin/students/${student._id}`, { method: "DELETE", headers: { Accept: "application/json" } });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Could not delete student.");
      setRevision((n) => n + 1);
    } catch (err) { setError(err.message); }
  }
  return <section id="manage-students" className="card cf-admin-feedback" aria-labelledby="students-title">
    <div className="cf-feedback-panel-heading"><div><h2 id="students-title">Manage students</h2><p>Search and update student profiles</p></div>{data && <span className="badge badge-sage">{data.total} students</span>}</div>
    <div className="cf-pipeline-toolbar"><label className="cf-catalog-search"><i className="fa-solid fa-magnifying-glass" aria-hidden="true" /><input type="search" aria-label="Search students" placeholder="Name or roll number" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} /></label></div>
    {error && <p className="cf-feedback-state" role="alert">{error}</p>}
    {!data && !error && <p className="cf-feedback-state" role="status">Loading students…</p>}
    {data && !data.students.length && <p className="cf-feedback-state">No students found.</p>}
    {data?.students.map((student) => <article key={student._id} className="cf-feedback-entry">
      {editing?._id === student._id ? <form onSubmit={save}><label className="form-label">Name<input className="form-control" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} maxLength="80" required /></label><label className="form-label">Branch<input className="form-control" value={editing.branch} onChange={(e) => setEditing({ ...editing, branch: e.target.value })} maxLength="100" required /></label><div className="flex gap-2"><button className="btn btn-primary btn-sm" disabled={saving}>Save</button><button className="btn btn-outline-secondary btn-sm" type="button" onClick={() => setEditing(null)}>Cancel</button></div></form> :
      <div className="cf-feedback-entry-head"><div><strong>{student.name}</strong><span>{student.rollNo} · {student.branch}</span><span>UG {student.ugCgpa} · PG {student.pgCgpa} · {student.appliedDrives?.length || 0} applications</span></div><div className="flex gap-2"><button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setEditing(student)}>Edit</button><button type="button" className="btn btn-outline-danger btn-sm" onClick={() => remove(student)}>Delete</button></div></div>}
    </article>)}
    {data && data.total > data.limit && <nav className="cf-feedback-pagination" aria-label="Student pages"><button type="button" className="btn btn-outline-primary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {Math.ceil(data.total / data.limit)}</span><button type="button" className="btn btn-outline-primary btn-sm" disabled={page * data.limit >= data.total} onClick={() => setPage(page + 1)}>Next</button></nav>}
  </section>;
}
