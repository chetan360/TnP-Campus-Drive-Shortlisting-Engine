const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const Feedback = require("../models/Feedback");
const feedbackRouter = require("../routes/feedback");

test("feedback is available only to TPO and coordinator roles", async (t) => {
  const originalFind = Feedback.find;
  const originalCount = Feedback.countDocuments;
  let queries = 0;
  Feedback.find = () => {
    queries++;
    const chain = { select: () => chain, sort: () => chain, skip: () => chain, limit: () => chain, lean: async () => [{ name: "Test" }] };
    return chain;
  };
  Feedback.countDocuments = async () => 1;
  const app = express();
  app.use((req, res, next) => {
    req.isAuthenticated = () => Boolean(req.get("x-test-user"));
    req.user = req.isAuthenticated() ? { _id: "test", role: req.get("x-test-user") } : null;
    next();
  });
  app.use("/feedback", feedbackRouter);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => {
    server.close();
    Feedback.find = originalFind;
    Feedback.countDocuments = originalCount;
  });
  const url = `http://127.0.0.1:${server.address().port}/feedback/admin`;
  const request = (user, suffix = "") => fetch(url + suffix, { headers: { Accept: "application/json", ...(user ? { "x-test-user": user } : {}) } });
  assert.equal((await request()).status, 401);
  assert.equal((await request("student")).status, 403);
  assert.equal((await request("coordinator", "?page=0")).status, 400);
  assert.equal(queries, 0);
  const response = await request("tpo");
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal((await response.json()).items[0].name, "Test");
  assert.equal(queries, 1);
});
