const renderReact = require("../utils/renderReact");
const express = require("express");
const passport = require("passport");
const User = require("../models/user");
const { normalizeCollegeEmail } = require("../utils/collegeEmail");
const { isLoggedIn } = require("../middleware");
const {
  addUsername,
  usernameExists,
} = require("../utils/usernameBloomFilter");

const router = express.Router();
const loginAttempts = new Map();
function limitLogin(req, res, next) {
  const now = Date.now();
  for (const [key, entry] of loginAttempts) if (entry.until <= now) loginAttempts.delete(key);
  const key = req.ip || "unknown";
  const entry = loginAttempts.get(key) || { count: 0, until: now + 15 * 60 * 1000 };
  entry.count++;
  loginAttempts.set(key, entry);
  if (entry.count > 10) {
    req.flash("error", "Too many sign-in attempts. Please try again later.");
    return res.redirect("/auth/login");
  }
  return next();
}
function signedInDestination(req) {
  const destination = req.session.redirectUrl || (["tpo", "coordinator"].includes(req.user.role) ? "/admin/dashboard" : "/drives");
  delete req.session.redirectUrl;
  return destination;
}

router.get("/login", (req, res) => renderReact(res, "Login"));
router.get("/signup", (req, res) => renderReact(res, "Signup"));
router.get("/change-password", isLoggedIn, (req, res) => renderReact(res, "ChangePassword"));
router.post("/change-password", isLoggedIn, async (req, res, next) => {
  try {
    const current = typeof req.body.currentPassword === "string" ? req.body.currentPassword : "";
    const password = typeof req.body.newPassword === "string" ? req.body.newPassword : "";
    if (!req.user.verifyPassword(current)) { req.flash("error", "Current password is incorrect."); return res.redirect("/auth/change-password"); }
    if (password.length < 10 || password.length > 256 || password !== req.body.confirmPassword) {
      req.flash("error", "Use at least 10 characters and ensure the new passwords match.");
      return res.redirect("/auth/change-password");
    }
    req.user.setPassword(password);
    await req.user.save();
    req.flash("success", "Password changed.");
    return res.redirect("/auth/change-password");
  } catch (error) { return next(error); }
});

router.get("/check-username", async (req, res, next) => {
  res.set("Cache-Control", "no-store");
  try {
    const username = String(req.query.username || "").trim();
    if (username.length < 3) {
      return res.status(400).json({
        available: false,
        message: "Username must contain at least 3 characters.",
      });
    }

    const exists = await usernameExists(User, username);
    return res.json({
      available: !exists,
      message: exists
        ? "This username is already registered."
        : "Username is available.",
    });
  } catch (err) {
    console.error("Username availability check failed:", err.message);
    return res.status(503).json({ available: false, message: "Could not check username availability. Please try again." });
  }
});

router.post(
  "/login",
  limitLogin,
  passport.authenticate("local", {
    failureRedirect: "/auth/login",
    failureFlash: true,
  }),
  (req, res) => {
    req.flash("success", "Welcome back to CampusFlow!");
    res.redirect(signedInDestination(req));
  },
);

router.post("/signup", async (req, res, next) => {
  try {
    const username = String(req.body.username || "").trim();
    const email = normalizeCollegeEmail(req.body.email);
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const fullName = String(req.body.fullName || "").trim();
    if (!username || !email || !password || !fullName || fullName.length > 80) {
      req.flash("error", "Full name, valid @pccoepune.org email, username, and password are required.");
      return res.redirect("/auth/signup");
    }
    if (username.length < 3 || username.length > 80 || password.length < 8 || password.length > 256) {
      req.flash("error", "Username must be 3–80 characters and password 8–256 characters.");
      return res.redirect("/auth/signup");
    }
    if (await usernameExists(User, username)) {
      req.flash("error", "Username already exists. Please choose another one.");
      return res.redirect("/auth/signup");
    }
    const user = new User({ username, email, fullName, role: "student" });
    user.setPassword(password);
    await user.save();
    addUsername(username);
    req.login(user, (err) => {
      if (err) return next(err);
      req.flash("success", "Student account created. Your email address has not been verified.");
      return res.redirect("/#drives");
    });
  } catch (err) {
    if (err?.code === 11000 && err?.keyPattern?.username) {
      req.flash("error", "Username already exists. Please choose another one.");
      return res.redirect("/auth/signup");
    }
    if (err?.code === 11000 && err?.keyPattern?.email) {
      req.flash("error", "This email is already registered.");
      return res.redirect("/auth/signup");
    }
    return next(err);
  }
});

router.post("/logout", (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.flash("success", "You have logged out successfully.");
    return res.redirect("/auth/login");
  });
});

module.exports = router;
