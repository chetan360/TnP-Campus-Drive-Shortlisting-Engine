const test = require("node:test");
const assert = require("node:assert/strict");
const { buildReadiness } = require("../controllers/readinessController");

const drive = {
  _id: "sample-drive",
  deadline: "2099-01-01",
  criteria: {
    minTenthPercentage: 75,
    minTwelfthPercentage: 70,
    minUgCgpa: 7.5,
    minPgCgpa: 8,
    maxBacklogs: 1,
  },
};

const atCutoffs = {
  tenthPercentage: 75,
  twelfthPercentage: 70,
  ugCgpa: 7.5,
  pgCgpa: 8,
  activeBacklogs: 1,
};

test("meeting every minimum and the maximum backlog count is eligible", () => {
  const { eligible, almost, notEligible } = buildReadiness([drive], atCutoffs);
  assert.equal(eligible.length, 1);
  assert.equal(eligible[0].matches.length, 5);
  assert.deepEqual(eligible[0].gaps, []);
  assert.deepEqual(almost, []);
  assert.deepEqual(notEligible, []);
});

test("a single missed cutoff is almost eligible and reports the gap", () => {
  for (const [change, gap] of [
    [{ twelfthPercentage: 69 }, { label: "12th / Diploma percentage", current: 69, required: 70, unit: "%", difference: 1 }],
    [{ ugCgpa: 7.25 }, { label: "UG CGPA", current: 7.25, required: 7.5, unit: "", difference: 0.25 }],
    [{ activeBacklogs: 2 }, { label: "active backlogs", current: 2, required: 1, unit: "", difference: 1 }],
  ]) {
    const { eligible, almost, notEligible } = buildReadiness([drive], { ...atCutoffs, ...change });
    assert.equal(almost.length, 1, gap.label);
    assert.deepEqual(almost[0].gaps, [gap]);
    assert.deepEqual(eligible, []);
    assert.deepEqual(notEligible, []);
  }
});
