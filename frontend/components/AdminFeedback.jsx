import React from "react";
import { apiFetch } from "../api";

export default function AdminFeedback() {
  const [page, setPage] = React.useState(1);
  const [attempt, setAttempt] = React.useState(0);
  const [state, setState] = React.useState({ loading: true, data: null, error: "" });

  React.useEffect(() => {
    const controller = new AbortController();
    setState({ loading: true, data: null, error: "" });
    apiFetch(`/feedback/admin?page=${page}`, { signal: controller.signal, cache: "no-store", headers: { Accept: "application/json" } })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.message || body.error || "Could not load feedback.");
        return body;
      })
      .then((data) => { if (!controller.signal.aborted) setState({ loading: false, data, error: "" }); })
      .catch((error) => { if (!controller.signal.aborted) setState({ loading: false, data: null, error: error.message }); });
    return () => controller.abort();
  }, [page, attempt]);

  const data = state.data;
  return <section className="cf-admin-feedback card" id="dashboard-feedback" aria-labelledby="dashboard-feedback-title">
    <div className="cf-feedback-panel-heading"><div><h2 id="dashboard-feedback-title">Feedback</h2><p>Messages shared by CampusFlow users</p></div>{data && <span className="badge badge-sage">{data.total} {data.total === 1 ? "response" : "responses"}</span>}</div>
    {state.loading ? <p className="cf-feedback-state" role="status">Loading feedback…</p> :
      state.error ? <div className="cf-feedback-state" role="alert"><p>{state.error}</p><button className="btn btn-outline-primary btn-sm" type="button" onClick={() => setAttempt((n) => n + 1)}>Try again</button></div> :
      data.items.length === 0 ? <p className="cf-feedback-state">{page === 1 ? "No feedback has been submitted yet." : "There is no feedback on this page."}</p> :
      <div className="cf-feedback-list">{data.items.map((item) => <article className="cf-feedback-entry" key={item._id}>
        <div className="cf-feedback-entry-head"><div><strong>{item.name || "Anonymous"}</strong>{item.email && <span>{item.email}</span>}</div><time dateTime={item.createdAt}>{item.createdAt ? new Date(item.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : ""}</time></div>
        <div className="cf-feedback-tags"><span>{item.category}</span><span aria-label={`Rating: ${item.rating} out of 5`}><i className="fa-solid fa-star" aria-hidden="true" /> {item.rating} / 5</span><span>Email: {item.emailStatus === "sent" ? "sent" : item.emailStatus === "failed" ? "failed" : "not configured"}</span></div>
        <p className="cf-feedback-message">{item.message}</p>
      </article>)}</div>}
    {data && data.total > data.limit && <div className="cf-feedback-pagination"><button className="btn btn-outline-primary btn-sm" disabled={page <= 1} onClick={() => setPage((n) => n - 1)} type="button">Previous</button><span>Page {page} of {Math.ceil(data.total / data.limit)}</span><button className="btn btn-outline-primary btn-sm" disabled={page * data.limit >= data.total} onClick={() => setPage((n) => n + 1)} type="button">Next</button></div>}
  </section>;
}
