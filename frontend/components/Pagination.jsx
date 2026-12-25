import React from "react";

export default function Pagination({ page, pages, onChange, label = "Pages" }) {
  if (pages <= 1) return null;
  return <nav className="cf-feedback-pagination" aria-label={label}><button type="button" className="btn btn-outline-primary btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button><span>Page {page} of {pages}</span><button type="button" className="btn btn-outline-primary btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button></nav>;
}
