import React from "react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <>
      <footer className="lampzi-footer cf-footer mt-auto">
        <div className="page-container cf-footer-inner">
          <Link className="cf-footer-brand" to="/#home" aria-label="CampusFlow home">
            <span className="cf-footer-mark"><i className="fa-solid fa-layer-group" aria-hidden="true" /></span>
            Campus<span className="cf-footer-accent">Flow</span>
          </Link>
          <p>&copy; {new Date().getFullYear()} TnP Campus Drive Shortlisting Engine &bull; Training &amp; Placement Cell</p>
        </div>
      </footer>

    </>
  );
}
