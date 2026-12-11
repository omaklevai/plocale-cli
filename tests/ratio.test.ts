import test from "node:test";
import assert from "node:assert/strict";
import { analyzeLine } from "../src/detect.ts";
import { parseArgs } from "../src/cli.ts";

test("ratios sum to one when letters are present", () => {
  const line = analyzeLine("abc 世界", 1, 0.2);
  const sum = Object.values(line.ratios).reduce((total, value) => total + value, 0);
  assert.ok(Math.abs(sum - 1) < 0.01);
});

test("defaults stay stable", () => {
  const options = parseArgs([]);
  assert.equal(options.minRatio, 0.2);
  assert.ok(options.maxLines > 0);
  assert.equal(options.json, false);
});
