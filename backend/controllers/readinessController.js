const Company = require("../models/Company");
const renderReact = require("../utils/renderReact");

const fields = [
  ["tenthPercentage", "10th percentage", "minTenthPercentage", "%"],
  ["twelfthPercentage", "12th / Diploma percentage", "minTwelfthPercentage", "%"],
  ["ugCgpa", "UG CGPA", "minUgCgpa", ""],
  ["pgCgpa", "PG CGPA", "minPgCgpa", ""],
  ["activeBacklogs", "active backlogs", "maxBacklogs", ""],
];

function parseProfile(body) {
  const profile = {};
  for (const [name] of fields) {
    const value = Number(body[name]);
    const max = name.includes("Percentage") ? 100 : name.includes("Cgpa") ? 10 : Number.MAX_SAFE_INTEGER;
    if (!Number.isFinite(value) || value < 0 || value > max) {
      throw new Error(`Enter a valid ${name}.`);
    }
    profile[name] = value;
  }
  return profile;
}

function evaluateDrive(drive, profile) {
  const gaps = [];
  const matches = [];
  for (const [profileField, label, criteriaField, unit] of fields) {
    const required = Number(drive.criteria?.[criteriaField] || 0);
    const current = profile[profileField];
    const eligible = criteriaField === "maxBacklogs" ? current <= required : current >= required;
    const difference = criteriaField === "maxBacklogs" ? current - required : required - current;
    const item = { label, current, required, unit, difference: Math.max(0, difference) };
    if (eligible) matches.push(item);
    else gaps.push(item);
  }

  const deadline = new Date(drive.deadline);
  const status = gaps.length === 0 ? "eligible" : gaps.length === 1 ? "almost" : "notEligible";
  return {
    id: String(drive._id),
    name: drive.name,
    role: drive.role,
    package: drive.package,
    deadline,
    deadlineLabel: deadline.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
    status,
    fitScore: Math.round((matches.length / fields.length) * 100),
    matches,
    gaps,
  };
}

function nextActions(results) {
  const actions = [];
  if (results.eligible.length) actions.push(`Apply to ${results.eligible.length} drive${results.eligible.length === 1 ? "" : "s"} where you already meet every listed requirement.`);
  const backlogGap = results.almost.concat(results.notEligible).some((drive) => drive.gaps.some((gap) => gap.label === "active backlogs"));
  if (backlogGap) actions.push("Clear active backlogs before the next matching drive deadline.");
  const cgpaGap = results.almost.concat(results.notEligible).some((drive) => drive.gaps.some((gap) => gap.label.includes("CGPA")));
  if (cgpaGap) actions.push("Track CGPA requirements early and target drives that match your current academic profile.");
  if (!actions.length) actions.push("Keep your resume current and check CampusFlow before each drive deadline.");
  return actions;
}

function buildReadiness(drives, profile) {
  const evaluated = drives.map((drive) => evaluateDrive(drive, profile));
  const results = {
    eligible: evaluated.filter((drive) => drive.status === "eligible"),
    almost: evaluated.filter((drive) => drive.status === "almost"),
    notEligible: evaluated.filter((drive) => drive.status === "notEligible"),
  };
  return { ...results, nextActions: nextActions(results) };
}

async function renderReadinessPage(req, res, next) {
  try {
    const activeDrives = await Company.countDocuments({ deadline: { $gte: new Date() } });
    return renderReact(res, "Readiness", { activeDrives });
  } catch (error) {
    return next(error);
  }
}

async function evaluateReadiness(req, res, next) {
  try {
    const profile = parseProfile(req.body || {});
    const drives = await Company.find({ deadline: { $gte: new Date() } }).sort({ deadline: 1 }).lean();
    return res.json({ success: true, profile, ...buildReadiness(drives, profile) });
  } catch (error) {
    if (error.message.startsWith("Enter a valid")) {
      return res.status(400).json({ success: false, error: error.message });
    }
    return next(error);
  }
}

module.exports = { renderReadinessPage, evaluateReadiness, buildReadiness };
