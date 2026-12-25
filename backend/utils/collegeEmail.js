const COLLEGE_EMAIL = /^[^\s@]+@pccoepune\.org$/i;

function normalizeCollegeEmail(value) {
  const email = String(value || "").trim().toLowerCase();
  return COLLEGE_EMAIL.test(email) ? email : null;
}

module.exports = { normalizeCollegeEmail };
