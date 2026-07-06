#!/usr/bin/env node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { analyzeFile } from "./detect.ts";
import type { DetectOptions, FileReport } from "./detect.ts";
import { formatJson, formatText } from "./report.ts";

const TEXT_EXT = new Set([".txt", ".md", ".prompt", ".jsonl", ".csv", ""]);

interface CliOptions extends DetectOptions {
  target: string;
  json: boolean;
  ext: Set<string>;
}

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    target: ".",
    minRatio: 0.2,
    maxLines: 5000,
    json: false,
    ext: TEXT_EXT,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--min-ratio") {
      const value = Number(argv[++i]);
      if (!Number.isFinite(value) || value <= 0 || value > 1) {
        throw new Error("--min-ratio must be between 0 and 1");
      }
      options.minRatio = value;
    } else if (arg === "--max-lines") {
      const value = Number(argv[++i]);
      if (!Number.isInteger(value) || value <= 0) {
        throw new Error("--max-lines must be a positive integer");
      }
      options.maxLines = value;
    } else if (arg === "--ext") {
      const raw = argv[++i] ?? "";
      options.ext = new Set(raw.split(",").map((item) => item.trim().replace(/^\.?/, ".")));
    } else if (arg === "--json") {
      options.json = true;
    } else if (arg === "--help" || arg === "-h") {
      options.target = "";
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown flag ${arg}`);
    } else {
      options.target = arg;
    }
  }
  return options;
}

export function collectFiles(root: string, ext: Set<string>): string[] {
  const stat = statSync(root);
  if (stat.isFile()) return [root];
  const found: string[] = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = join(root, entry.name);
    if (entry.isDirectory()) found.push(...collectFiles(full, ext));
    else if (entry.isFile() && ext.has(extname(entry.name))) found.push(full);
  }
  return found.sort();
}

const USAGE = `plocale <path> [options]

  --min-ratio <n>   per-script share needed to count as mixed (default 0.2)
  --max-lines <n>   stop reading a file after n lines (default 5000)
  --ext <list>      comma separated extensions to scan
  --json            emit JSON instead of text
  --help            show this message`;

export function main(argv: string[]): number {
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error((error as Error).message);
    return 2;
  }
  if (!options.target) {
    console.log(USAGE);
    return 0;
  }
  const root = resolve(options.target);
  let files: string[];
  try {
    files = collectFiles(root, options.ext);
  } catch (error) {
    console.error(`cannot read ${options.target}: ${(error as Error).message}`);
    return 2;
  }
  const reports: FileReport[] = files.map((file) =>
    analyzeFile(relative(process.cwd(), file), readFileSync(file, "utf8"), options),
  );
  const output = options.json ? formatJson(reports) : formatText(reports, options.minRatio);
  console.log(output);
  const mixed = reports.reduce((sum, report) => sum + report.mixedCount, 0);
  return mixed > 0 ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exitCode = main(process.argv.slice(2));
}
