module.exports.isLoggedIn = (req, res, next) => {
  if (!req.isAuthenticated()) {
    if (req.get("Accept")?.includes("application/json")) {
      return res.status(401).json({
        error: "Authentication required.",
        redirectTo: "/auth/login",
      });
    }
    req.flash("error", "You must be logged first!");
    // store the redirect url
    req.session.redirectUrl = req.originalUrl;
    return res.redirect("/auth/login");
  }
  next();
};

module.exports.saveRedirectUrl = (req, res, next) => {
  if (req.session.redirectUrl) {
    // preserve the redirect url in locals
    res.locals.redirectUrl = req.session.redirectUrl;
  }
  next();
};

module.exports.isCoordinator = (req, res, next) => {
  if (!req.isAuthenticated()) return module.exports.isLoggedIn(req, res, next);
  if (["tpo", "coordinator"].includes(req.user.role)) return next();
  if (req.get("Accept")?.includes("application/json")) return res.status(403).json({ error: "Coordinator access required." });
  return res.status(403).send("Coordinator access required.");
};

module.exports.isTpo = (req, res, next) => {
  if (!req.isAuthenticated()) return module.exports.isLoggedIn(req, res, next);
  if (req.user.role === "tpo") return next();
  if (req.get("Accept")?.includes("application/json")) return res.status(403).json({ error: "TPO access required." });
  return res.status(403).send("TPO access required.");
};

module.exports.isStudent = (req, res, next) => {
  if (!req.isAuthenticated()) return module.exports.isLoggedIn(req, res, next);
  if (req.user.role === "student") return next();
  if (req.get("Accept")?.includes("application/json")) return res.status(403).json({ error: "Student access required." });
  return res.status(403).send("Student access required.");
};
