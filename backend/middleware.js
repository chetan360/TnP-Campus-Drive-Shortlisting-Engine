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
