import test from "node:test";
import assert from "node:assert/strict";
import {
  analyzeFile,
  analyzeLine,
  classify,
  countScripts,
  scriptFamily,
} from "../src/detect.ts";
import { parseArgs } from "../src/cli.ts";

test("classify separates latin from han", () => {
  assert.equal(classify("a".codePointAt(0)!), "latin");
  assert.equal(classify("漢".codePointAt(0)!), "han");
  assert.equal(classify(" ".codePointAt(0)!), null);
});

test("countScripts ignores punctuation and digits", () => {
  const counts = countScripts("hi, 42 世界");
  assert.deepEqual(counts, [
    { script: "han", count: 2 },
    { script: "latin", count: 2 },
  ]);
});

test("mixed line crosses the ratio", () => {
  const line = analyzeLine("ab 世界", 1, 0.2);
  assert.equal(line.mixed, true);
  assert.equal(line.ratios.latin, 0.5);
});

test("single script line stays clean", () => {
  const line = analyzeLine("only english words here", 2, 0.2);
  assert.equal(line.mixed, false);
});

test("japanese scripts collapse into one family", () => {
  assert.equal(scriptFamily("hiragana"), "cjk");
  assert.equal(scriptFamily("han"), "cjk");
  assert.equal(scriptFamily("latin"), "latin");
});

test("analyzeFile skips blanks and caps at maxLines", () => {
  const report = analyzeFile("prompt.md", "hello\n\nworld 世界\n", {
    minRatio: 0.2,
    maxLines: 2,
  });
  assert.equal(report.lines.length, 1);
  assert.equal(report.mixedCount, 0);
});

test("parseArgs rejects a bad ratio", () => {
  assert.throws(() => parseArgs(["--min-ratio", "3"]), /between 0 and 1/);
});

test("parseArgs keeps defaults", () => {
  const options = parseArgs([]);
  assert.equal(options.minRatio, 0.2);
  assert.equal(options.maxLines, 5000);
});
