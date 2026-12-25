import React from "react";
import { Link } from "react-router-dom";
import { apiUrl } from "../api";
import AuthShell from "../components/AuthShell";

export default function Login() {
  return <AuthShell mode="login"><form action={apiUrl("/auth/login")} method="POST" className="needs-validation" noValidate>
    <div className="mb-4"><label className="form-label" htmlFor="username">Username or email</label><input className="form-control" id="username" name="username" autoComplete="username" required /></div>
    <div className="mb-4"><label className="form-label" htmlFor="password">Password</label><input className="form-control" id="password" name="password" type="password" autoComplete="current-password" required /></div>
    <button className="clerk-submit-btn mt-6" type="submit">Sign in <i className="fa-solid fa-arrow-right" aria-hidden="true" /></button>
    <div className="clerk-auth-footer">New student? <Link to="/auth/signup">Create an account</Link></div>
  </form></AuthShell>;
}
