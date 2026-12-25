import React from "react";
import { apiFetch } from "../api";

const sectionNames = { drives: "campus drives", readiness: "readiness", results: "placement results", stories: "interview stories" };

function SectionLoading({ id }) {
  return <div className="cf-section-loading" role="status">
    <p><span className="cf-loading-dot" aria-hidden="true" /> Loading {sectionNames[id] || id}…</p>
    <div className="cf-skeleton-heading" aria-hidden="true" />
    <div className={`cf-skeleton-grid ${id === "readiness" ? "cf-skeleton-form" : ""}`} aria-hidden="true">
      {Array.from({ length: id === "readiness" ? 2 : 3 }, (_, index) => <div className="cf-skeleton-card" key={index}><span /><span /><span /><span /></div>)}
    </div>
  </div>;
}

export default function PublicSection({ id, path, page: Page, expectedPage, currentUser, pageProps, dark = false }) {
  const [state, setState] = React.useState({ loading: true, data: null, error: "" });
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    const controller = new AbortController();
    setState({ loading: true, data: null, error: "" });
    apiFetch(path, { signal: controller.signal, cache: "no-store", headers: { Accept: "application/json" } })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok || payload.page !== expectedPage) throw new Error("This section could not be loaded.");
        return payload.data;
      })
      .then((data) => { if (!controller.signal.aborted) setState({ loading: false, data, error: "" }); })
      .catch(() => { if (!controller.signal.aborted) setState({ loading: false, data: null, error: "This section could not be loaded. Please try again." }); });
    return () => controller.abort();
  }, [path, expectedPage, attempt]);

  return (
    <section id={id} data-section={id} aria-busy={state.loading} className={`cf-public-section ${dark ? "cf-public-alt" : ""}`}>
      <div className="cf-shell cf-section-content">
        {state.loading ? <SectionLoading id={id} /> : state.error ? <div className="cf-section-status" role="alert"><p>{state.error}</p><button type="button" className="btn btn-outline-primary" onClick={() => setAttempt((n) => n + 1)}>Try again</button></div> : <Page {...state.data} {...pageProps} currentUser={currentUser} embedded />}
      </div>
    </section>
  );
}
