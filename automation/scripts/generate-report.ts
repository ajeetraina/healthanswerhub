/**
 * Daily execution report (machine-readable JSON + human GitHub Actions summary).
 *
 * Assembles the per-run state produced by run-pipeline.ts into
 * automation/state/report-<date>.json and prints a Markdown summary suitable
 * for `>> $GITHUB_STEP_SUMMARY`. Never reports fabricated search metrics — it
 * echoes only what the pipeline actually recorded.
 *
 *   bun automation/scripts/generate-report.ts <run-state.json>
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { PATHS } from "./policy";

export type RunState = {
  date: string;
  startedAt: string;
  finishedAt: string;
  dockerAgentVersion: string;
  model: string;
  dryRun: boolean;
  candidateTopics: { title: string; category: string; opportunityScore?: number }[];
  selectedTopics: string[];
  rejectedTopics: { title: string; reason: string }[];
  articles: {
    slug: string;
    decision: string;
    riskLevel: string;
    published: boolean;
    url: string;
    failedGates: string[];
  }[];
  quarantined: string[];
  errors: string[];
  warnings: string[];
};

export function toMarkdown(s: RunState): string {
  const published = s.articles.filter((a) => a.published);
  const lines: string[] = [];
  lines.push(`# Daily Health Content Report — ${s.date}`);
  lines.push("");
  lines.push(`- **Mode:** ${s.dryRun ? "DRY RUN (no writes)" : "LIVE"}`);
  lines.push(`- **Docker Agent:** ${s.dockerAgentVersion} · **Model:** ${s.model}`);
  lines.push(`- **Duration:** ${s.startedAt} → ${s.finishedAt}`);
  lines.push(
    `- **Candidate topics:** ${s.candidateTopics.length} · **Selected:** ${s.selectedTopics.length}`,
  );
  lines.push(
    `- **Published:** ${published.length} · **Quarantined:** ${s.quarantined.length} · **Rejected:** ${s.articles.length - published.length - s.quarantined.length}`,
  );
  lines.push("");
  if (published.length) {
    lines.push("## Published");
    for (const a of published) lines.push(`- [${a.slug}](${a.url}) — risk ${a.riskLevel}`);
    lines.push("");
  }
  const notPublished = s.articles.filter((a) => !a.published);
  if (notPublished.length) {
    lines.push("## Not published");
    for (const a of notPublished)
      lines.push(
        `- \`${a.slug}\` — **${a.decision}** (risk ${a.riskLevel})${a.failedGates.length ? ` — failed: ${a.failedGates.join(", ")}` : ""}`,
      );
    lines.push("");
  }
  if (s.rejectedTopics.length) {
    lines.push("## Rejected topics");
    for (const t of s.rejectedTopics) lines.push(`- ${t.title} — ${t.reason}`);
    lines.push("");
  }
  if (s.errors.length) lines.push(`## Errors\n${s.errors.map((e) => `- ${e}`).join("\n")}\n`);
  if (s.warnings.length) lines.push(`## Warnings\n${s.warnings.map((w) => `- ${w}`).join("\n")}\n`);
  lines.push("---");
  lines.push(
    "_Infrastructure cost: $0 (local open-weight model via Docker Model Runner; free RSS/API sources). AI-assisted content with automated evidence and safety checks — not physician-reviewed._",
  );
  return lines.join("\n");
}

export function writeReport(s: RunState): { jsonPath: string; markdown: string } {
  mkdirSync(PATHS.state, { recursive: true });
  const jsonPath = join(PATHS.state, `report-${s.date}.json`);
  writeFileSync(jsonPath, JSON.stringify(s, null, 2) + "\n");
  const markdown = toMarkdown(s);
  writeFileSync(join(PATHS.state, `report-${s.date}.md`), markdown + "\n");
  return { jsonPath, markdown };
}

if (import.meta.main) {
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: bun automation/scripts/generate-report.ts <run-state.json>");
    process.exit(1);
  }
  const state = JSON.parse(readFileSync(file, "utf8")) as RunState;
  const { jsonPath, markdown } = writeReport(state);
  console.log(markdown);
  console.error(`\n✓ report written → ${jsonPath}`);
}
