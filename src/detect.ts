export type ScriptName =
  | "latin"
  | "han"
  | "hiragana"
  | "katakana"
  | "hangul"
  | "cyrillic"
  | "arabic"
  | "devanagari"
  | "other";

export interface ScriptCount {
  script: ScriptName;
  count: number;
}

export interface LineResult {
  line: number;
  text: string;
  total: number;
  counts: ScriptCount[];
  ratios: Record<string, number>;
  mixed: boolean;
}

export interface FileReport {
  path: string;
  lines: LineResult[];
  totals: Record<string, number>;
  mixedCount: number;
}

export interface DetectOptions {
  minRatio: number;
  maxLines: number;
}

const RANGES: ReadonlyArray<readonly [number, number, ScriptName]> = [
  [0x0041, 0x005a, "latin"],
  [0x0061, 0x007a, "latin"],
  [0x00c0, 0x024f, "latin"],
  [0x0400, 0x04ff, "cyrillic"],
  [0x0600, 0x06ff, "arabic"],
  [0x0900, 0x097f, "devanagari"],
  [0x3040, 0x309f, "hiragana"],
  [0x30a0, 0x30ff, "katakana"],
  [0x3400, 0x4dbf, "han"],
  [0x4e00, 0x9fff, "han"],
  [0x1100, 0x11ff, "hangul"],
  [0xac00, 0xd7a3, "hangul"],
];

const LETTER = /^\p{L}$/u;

export function classify(cp: number): ScriptName | null {
  for (const [lo, hi, name] of RANGES) {
    if (cp >= lo && cp <= hi) return name;
  }
  return LETTER.test(String.fromCodePoint(cp)) ? "other" : null;
}

export function scriptFamily(script: ScriptName): string {
  if (script === "han" || script === "hiragana" || script === "katakana") {
    return "cjk";
  }
  return script;
}

export function countScripts(text: string): ScriptCount[] {
  const tally = new Map<ScriptName, number>();
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (cp === undefined) continue;
    const script = classify(cp);
    if (script === null) continue;
    tally.set(script, (tally.get(script) ?? 0) + 1);
  }
  return [...tally.entries()]
    .map(([script, count]) => ({ script, count }))
    .sort((a, b) => b.count - a.count || a.script.localeCompare(b.script));
}

export function analyzeLine(text: string, lineNo: number, minRatio: number): LineResult {
  const counts = countScripts(text);
  const total = counts.reduce((sum, item) => sum + item.count, 0);
  const ratios: Record<string, number> = {};
  const families = new Map<string, number>();
  for (const item of counts) {
    ratios[item.script] = total === 0 ? 0 : Number((item.count / total).toFixed(3));
    const family = scriptFamily(item.script);
    families.set(family, (families.get(family) ?? 0) + item.count);
  }
  const strong = [...families.values()].filter(
    (count) => total > 0 && count / total >= minRatio,
  );
  return { line: lineNo, text, total, counts, ratios, mixed: strong.length >= 2 };
}

export function analyzeFile(path: string, content: string, options: DetectOptions): FileReport {
  const lines: LineResult[] = [];
  const totals: Record<string, number> = {};
  const raw = content.split(/\r?\n/).slice(0, options.maxLines);
  raw.forEach((text, index) => {
    if (text.trim().length === 0) return;
    const result = analyzeLine(text, index + 1, options.minRatio);
    for (const item of result.counts) {
      totals[item.script] = (totals[item.script] ?? 0) + item.count;
    }
    lines.push(result);
  });
  return {
    path,
    lines,
    totals,
    mixedCount: lines.filter((line) => line.mixed).length,
  };
}
