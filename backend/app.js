const renderReact = require("./utils/renderReact");
const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const flash = require("connect-flash");
require("dotenv").config();

const frontendUrl = process.env.FRONTEND_URL?.replace(/\/$/, "");
const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public"), { index: false }));

app.use((req, res, next) => {
  const origin = req.get("Origin")?.replace(/\/$/, "");
  if (origin && allowedOrigins.includes(origin)) {
    res.header("Access-Control-Allow-Origin", origin);
    res.header("Access-Control-Allow-Credentials", "true");
    res.header("Vary", "Origin");
    res.header("Access-Control-Allow-Headers", "Content-Type, Accept");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  return next();
});

// Reject browser-originated writes from unrelated sites. Requests without an
// Origin header (such as same-origin tools or server clients) still use auth.
app.use((req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const origin = req.get("Origin")?.replace(/\/$/, "");
  if (!origin) return next();
  const ownOrigin = `${req.protocol}://${req.get("host")}`;
  if (origin === ownOrigin || allowedOrigins.includes(origin) || origin === frontendUrl) return next();
  return res.status(403).json({ error: "Request origin is not allowed." });
});

app.use((req, res, next) => {
  if (!frontendUrl) return next();
  const redirect = res.redirect.bind(res);
  res.redirect = (statusOrUrl, maybeUrl) => {
    const status = typeof statusOrUrl === "number" ? statusOrUrl : 302;
    const url = typeof statusOrUrl === "number" ? maybeUrl : statusOrUrl;
    const destination = url?.startsWith("/") ? `${frontendUrl}${url}` : url;
    return redirect(status, destination);
  };
  return next();
});

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

const session = require("express-session");
const MongoStore = require("connect-mongo");
const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;
const User = require("./models/user.js");
const authRouter = require("./routes/auth");
const shortlistingRouter = require("./routes/shortlist");
const driveRouter = require("./routes/drive");
const experienceRouter = require("./routes/experience");
const chatRouter = require("./routes/chat");
const readinessRouter = require("./routes/readiness");
const feedbackRouter = require("./routes/feedback");
const studentsRouter = require("./routes/students");
const coordinatorsRouter = require("./routes/coordinators");
const { getAdminDashboard, submitApplication } = require("./controllers/driveController");
const { isCoordinator, isStudent, isTpo, saveRedirectUrl } = require("./middleware");
const ExpressError = require("./utils/ExpressError");

const dbUrl = process.env.DB_URL;
if (!dbUrl || !process.env.SECRET) {
  throw new Error("DB_URL and SECRET must be configured");
}

async function main() {
  await mongoose.connect(dbUrl);
}
main()
  .then(() => {
    console.log("MongoDB is connected");
  })
  .catch((err) => {
    console.log("MongoDB connection error:", err.message);
  });

const store = MongoStore.create({
  mongoUrl: dbUrl,
  touchAfter: 24 * 3600,
});

store.on("error", (err) => {
  console.log("Error in Mongo Session Store", err);
});

const sessionOptions = {
  store,
  secret: process.env.SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    expires: Date.now() + 1000 * 60 * 60 * 24 * 7,
    maxAge: 1000 * 60 * 60 * 24 * 7,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  },
};

app.use(session(sessionOptions));
app.use(flash());
app.use(saveRedirectUrl);
app.use(passport.initialize());
app.use(passport.session());

app.use((req, res, next) => {
  res.locals.currentUser = req.user;
  res.locals.messages = req.flash();
  next();
});

passport.use(
  new LocalStrategy(async (username, password, done) => {
    try {
      const identifier = String(username || "").trim();
      const escaped = identifier.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const user = await User.findOne(identifier.includes("@")
        ? { email: { $regex: `^${escaped}$`, $options: "i" } }
        : { username: identifier });
      if (!user || !(await user.verifyPassword(password))) {
        return done(null, false, { message: "Invalid username or password" });
      }
      return done(null, user);
    } catch (err) {
      return done(err);
    }
  })
);


// Serialize and deserialize user
passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});

// Primary Home Route
app.get("/", (req, res) => {
  renderReact(res, "Home");
});

// Mount Feature Routers
app.use("/auth", authRouter);
app.use("/shortlist", shortlistingRouter);
app.use("/drives", driveRouter);
app.use("/experiences", experienceRouter);
app.use("/chat", chatRouter);
app.use("/readiness", readinessRouter);
app.use("/feedback", feedbackRouter);
app.use("/admin/students", studentsRouter);
app.use("/admin/coordinators/api", coordinatorsRouter);

// Drive route aliases
app.get("/drive/apply", (req, res) => res.redirect("/drives"));
app.get("/drive/result", (req, res) => res.redirect("/drives/results"));
app.get("/drive/apply/:id", (req, res) => res.redirect(`/drives/${req.params.id}/apply`));
app.post("/drive/apply/:id", isStudent, submitApplication);

// Admin dashboard shortcut route
app.get("/admin/dashboard", isCoordinator, getAdminDashboard);
app.get("/admin/drives", isCoordinator, getAdminDashboard);
app.get("/admin/manage-students", isCoordinator, (req, res) => renderReact(res, "ManageStudents"));
app.get("/admin/feedback", isCoordinator, (req, res) => renderReact(res, "AdminFeedback"));
app.get("/admin/coordinators", isTpo, (req, res) => renderReact(res, "ManageCoordinators"));

// Browser routes are handled by React Router after Express serves the SPA shell.
app.get("/favicon.ico", (req, res) => res.status(204).end());
app.get("*", (req, res, next) => {
  if (!path.extname(req.path) && req.accepts("html")) {
    return res.sendFile(path.join(__dirname, "public", "index.html"));
  }
  return next();
});

// 404 Catch-all handler
app.all("*", (req, res, next) => {
  next(new ExpressError(404, "Page Not Found"));
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(err);
  const { statusCode = 500, message = "Something went wrong." } = err;
  res.status(statusCode);
  renderReact(res, "ErrorPage", { message: err.message || message });
});

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server is listening on port ${PORT}`);
  });
}

module.exports = app;
