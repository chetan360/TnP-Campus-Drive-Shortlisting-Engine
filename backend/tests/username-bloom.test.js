const test = require("node:test");
const assert = require("node:assert/strict");
const { BloomFilter, usernameExists, addUsername } = require("../utils/usernameBloomFilter");

test("Bloom filter normalizes usernames and preserves inserted values", () => {
  const filter = new BloomFilter(1024, 4);
  filter.add("  Chetan  ");
  assert.equal(filter.mightContain("chetan"), true);
  assert.equal(filter.mightContain("CHETAN"), true);
});

test("availability checks MongoDB even when the local filter is stale, and confirms false positives", async () => {
  let users = [{ username: "Existing" }];
  const User = {
    find: () => ({ lean: async () => [...users] }),
    exists: async ({ username }) => users.some((user) => new RegExp(username.$regex, username.$options).test(user.username)),
  };
  assert.equal(await usernameExists(User, "existing"), true);
  assert.equal(await usernameExists(User, "available"), false);
  users.push({ username: "AddedElsewhere" });
  assert.equal(await usernameExists(User, "addedelsewhere"), true);
  addUsername("FalsePositive");
  assert.equal(await usernameExists(User, "falsepositive"), false);
  users.push({ username: "name.with+symbols" });
  assert.equal(await usernameExists(User, "name.with+symbols"), true);
  assert.equal(await usernameExists(User, "nameXwithsymbols"), false);
});
