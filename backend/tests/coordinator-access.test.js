const test = require("node:test");
const assert = require("node:assert/strict");
const { isCoordinator, isTpo, isStudent } = require("../middleware");
const { normalizeCollegeEmail } = require("../utils/collegeEmail");

test("college email validation matches the exact domain", () => {
  assert.equal(normalizeCollegeEmail(" Student@PCCOEPUNE.ORG "), "student@pccoepune.org");
  assert.equal(normalizeCollegeEmail("student@pccoepune.org.example.com"), null);
});

test("role middleware enforces TPO, coordinator and student access", () => {
  function check(middleware, role) {
    let code = null, next = false;
    const req = { isAuthenticated: () => Boolean(role), user: role ? { role } : null, get: () => "application/json" };
    const res = { status(value) { code = value; return this; }, json() { return this; } };
    middleware(req, res, () => { next = true; });
    return { code, next };
  }
  assert.deepEqual(check(isCoordinator, null), { code: 401, next: false });
  assert.deepEqual(check(isCoordinator, "student"), { code: 403, next: false });
  assert.deepEqual(check(isCoordinator, "coordinator"), { code: null, next: true });
  assert.deepEqual(check(isCoordinator, "tpo"), { code: null, next: true });
  assert.deepEqual(check(isTpo, "coordinator"), { code: 403, next: false });
  assert.deepEqual(check(isTpo, "tpo"), { code: null, next: true });
  assert.deepEqual(check(isStudent, "tpo"), { code: 403, next: false });
  assert.deepEqual(check(isStudent, "student"), { code: null, next: true });
});
