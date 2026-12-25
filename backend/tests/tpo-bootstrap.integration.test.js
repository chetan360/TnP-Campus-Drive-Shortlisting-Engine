const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const User = require("../models/user");
const createTpo = require("../scripts/createTpo");

test("existing TPO email requires explicit ID migration and preserves account identity", { skip: !process.env.TPO_TEST_DB_URL }, async (t) => {
  const oldDb = process.env.DB_URL, oldPassword = process.env.TPO_INITIAL_PASSWORD, oldMigration = process.env.TPO_MIGRATE_EXISTING_USER_ID;
  t.after(async () => {
    await mongoose.disconnect();
    for (const [key, value] of Object.entries({ DB_URL: oldDb, TPO_INITIAL_PASSWORD: oldPassword, TPO_MIGRATE_EXISTING_USER_ID: oldMigration })) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  });
  process.env.DB_URL = process.env.TPO_TEST_DB_URL;
  process.env.TPO_INITIAL_PASSWORD = "temporary-test-password";
  delete process.env.TPO_MIGRATE_EXISTING_USER_ID;
  await mongoose.connect(process.env.DB_URL);
  const existing = await User.create({ username: "previous-google-user", email: "chetan.mankar26@pccoepune.org", googleId: "test-google-id" });
  await mongoose.disconnect();
  await assert.rejects(createTpo(), /existing account/);
  process.env.TPO_MIGRATE_EXISTING_USER_ID = String(existing._id);
  await createTpo();
  await mongoose.connect(process.env.DB_URL);
  const migrated = await User.findById(existing._id);
  assert.equal(migrated.username, "chetan360");
  assert.equal(migrated.role, "tpo");
  assert.equal(migrated.verifyPassword("temporary-test-password"), true);
  assert.equal(migrated.googleId, "test-google-id");
  await mongoose.disconnect();
  await assert.rejects(createTpo(), /TPO account already exists/);
});
