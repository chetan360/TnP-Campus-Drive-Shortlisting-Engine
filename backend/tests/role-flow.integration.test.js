const test = require("node:test");
const assert = require("node:assert/strict");

test("TPO, coordinator and student flows on a disposable test database", { skip: !process.env.ROLE_TEST_BASE_URL }, async () => {
  const base = process.env.ROLE_TEST_BASE_URL;
  const suffix = Date.now().toString();
  const encode = (body) => new URLSearchParams(body);
  async function request(path, options = {}, cookie) {
    return fetch(base + path, { redirect: "manual", ...options, headers: { ...(cookie ? { Cookie: cookie } : {}), ...options.headers } });
  }
  const form = (body) => ({ method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: encode(body) });
  let response = await request("/auth/login", form({ username: "chetan360", password: "temporary-test-password" }));
  assert.equal(response.status, 302);
  assert.equal(response.headers.get("location"), "/admin/dashboard");
  const tpo = response.headers.get("set-cookie").split(";")[0];

  const coordinatorUsername = `coord${suffix}`;
  response = await request("/admin/coordinators/api", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ username: coordinatorUsername, fullName: "Test Coordinator", email: `c${suffix}@pccoepune.org`, password: "coordinator-test-pass" }) }, tpo);
  assert.equal(response.status, 201);
  response = await request("/auth/login", form({ username: coordinatorUsername, password: "coordinator-test-pass" }));
  assert.equal(response.headers.get("location"), "/admin/dashboard");
  const coordinator = response.headers.get("set-cookie").split(";")[0];
  response = await request("/admin/coordinators/api", { headers: { Accept: "application/json" } }, coordinator);
  assert.equal(response.status, 403);

  response = await request("/auth/signup", form({ username: `student${suffix}`, email: `s${suffix}@pccoepune.org`, fullName: "Test Student", password: "student-test-pass", role: "tpo" }));
  assert.equal(response.status, 302);
  const student = response.headers.get("set-cookie").split(";")[0];
  response = await request("/admin/dashboard", { headers: { Accept: "application/json" } }, student);
  assert.equal(response.status, 403);
  response = await request("/admin/students", { headers: { Accept: "application/json" } }, student);
  assert.equal(response.status, 403);
  response = await request("/experiences", form({ content: "My interview experience included a technical round and preparation for web development." }), student);
  assert.equal(response.status, 302);
  assert.match(response.headers.get("location"), /^\/experiences\//);

  const driveName = `Test Drive ${suffix}`;
  response = await request("/drives", form({ name: driveName, role: "Engineer", package: "5 LPA", description: "Test drive", deadline: "2099-12-31", minTenthPercentage: "60", minTwelfthPercentage: "60", minUgCgpa: "6", minPgCgpa: "6", maxBacklogs: "0" }), coordinator);
  assert.equal(response.status, 302);
  response = await request("/drives", { headers: { Accept: "application/json" } });
  const drive = (await response.json()).data.companies.find((item) => item.name === driveName);
  assert.ok(drive);
  response = await request(`/drive/apply/${drive._id}`, form({ name: "Test Student", rollNo: `TEST${suffix}`, branch: "MCA", tenthPercentage: "80", twelfthPercentage: "80", ugCgpa: "8", pgCgpa: "8", resumeLink: "https://example.com/resume", activeBacklogs: "0" }), student);
  assert.equal(response.status, 302);
  response = await request("/admin/students", { headers: { Accept: "application/json" } }, coordinator);
  assert.equal(response.status, 200);
  assert.ok((await response.json()).students.some((item) => item.rollNo === `TEST${suffix}`));
  response = await request("/admin/coordinators/api", { headers: { Accept: "application/json" } }, student);
  assert.equal(response.status, 403);
});
