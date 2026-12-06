import test from "node:test";
import assert from "node:assert/strict";
import { overlaps, validateDateRange } from "../convex/lib/bookingRules.ts";

test("date ranges use half-open overlap logic", () => {
  assert.equal(overlaps(10, 20, 15, 25), true);
  assert.equal(overlaps(10, 20, 20, 30), false);
  assert.equal(overlaps(10, 20, 5, 10), false);
});

test("date ranges that touch at the boundary do not conflict", () => {
  assert.equal(overlaps(100, 200, 200, 300), false);
});

test("valid future borrowing range is accepted", () => {
  assert.doesNotThrow(() => validateDateRange(2_000, 3_000, 1_000));
});

test("past or invalid date ranges are rejected", () => {
  assert.throws(() => validateDateRange(999, 3_000, 1_000), /past/);
  assert.throws(() => validateDateRange(2_000, 2_000, 1_000), /after/);
  assert.throws(() => validateDateRange(1.5, 3_000, 1_000), /valid borrowing dates/);
});
