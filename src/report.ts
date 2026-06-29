import type { FileReport, LineResult } from "./detect.ts";

function formatLine(line: LineResult): string {
  const parts = line.counts.map((item) => `${item.script}:${item.count}`).join(" ");
  const mark = line.mixed ? "MIXED" : "ok";
  return `  ${String(line.line).padStart(4)}  ${mark.padEnd(5)}  ${parts}`;
}

export function formatText(reports: FileReport[], minRatio: number): string {
  const out: string[] = [`min-ratio ${minRatio.toFixed(2)}`];
  let mixedTotal = 0;
  for (const report of reports) {
    mixedTotal += report.mixedCount;
    out.push("");
    out.push(`${report.path}  (${report.lines.length} lines, ${report.mixedCount} mixed)`);
    const scripts = Object.entries(report.totals)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => `${name}=${count}`)
      .join(" ");
    out.push(`  scripts: ${scripts || "none"}`);
    for (const line of report.lines) {
      if (line.mixed) out.push(formatLine(line));
    }
  }
  out.push("");
  out.push(`${reports.length} file(s), ${mixedTotal} mixed line(s)`);
  return out.join("\n");
}

export function formatJson(reports: FileReport[]): string {
  return JSON.stringify({ files: reports }, null, 2);
}
