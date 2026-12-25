import React from "react";
import { apiUrl } from "../api";

export default function ChangePassword() {
  return <section className="card p-6" style={{ maxWidth: 520 }}>
    <h1>Change password</h1><p className="text-muted mb-4">Choose a new password for your account.</p>
    <form action={apiUrl("/auth/change-password")} method="POST" className="needs-validation" noValidate>
      <label className="form-label">Current password<input className="form-control" name="currentPassword" type="password" autoComplete="current-password" required /></label>
      <label className="form-label">New password<input className="form-control" name="newPassword" type="password" minLength="10" maxLength="256" autoComplete="new-password" required /></label>
      <label className="form-label">Confirm new password<input className="form-control" name="confirmPassword" type="password" minLength="10" maxLength="256" autoComplete="new-password" required /></label>
      <div><button className="btn btn-primary" type="submit">Update password</button></div>
    </form>
  </section>;
}
