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
import type { AnalyticsSnapshot } from "../analytics/types";

export type RunState = {
  date: string;
  startedAt: string;
  finishedAt: string;
  dockerAgentVersion: string;
  model: string;
  /** Worst-case estimated USD model spend for this run (0 for NVIDIA free / local / offline). */
  estimatedCostUsd?: number;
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
  /** Weighted topic scoring (score-topics.ts): top candidates + run-level caveats. */
  topicScoring?: {
    ranked: {
      title: string;
      category: string;
      total: number;
      components: Record<string, number>;
      notes: string[];
    }[];
    caveats: string[];
  };
  /** Optional read-only analytics snapshot captured at the start of the run. */
  analytics?: AnalyticsSnapshot | null;
};

/** Compact daily analytics lines (full snapshot lives in analytics-<date>.json). */
function analyticsLines(a: AnalyticsSnapshot): string[] {
  const lines = ["## Analytics (read-only)"];
  if (a.cloudflare.available) {
    const c = a.cloudflare.data;
    lines.push(
      `- **Cloudflare (${a.windowDays}d):** ${c.pageViews.toLocaleString("en-US")} page views, ` +
        `${c.requests.toLocaleString("en-US")} requests, ${c.uniques.toLocaleString("en-US")} uniques`,
    );
  } else lines.push(`- **Cloudflare:** unavailable — ${a.cloudflare.reason}`);
  if (a.searchConsoleQueries.available) {
    const t = a.searchConsoleQueries.data.totals;
    lines.push(
      `- **Search Console (${a.windowDays}d):** ${t.clicks.toLocaleString("en-US")} clicks, ` +
        `${t.impressions.toLocaleString("en-US")} impressions, pos ${t.position.toFixed(1)}`,
    );
  } else lines.push(`- **Search Console:** unavailable — ${a.searchConsoleQueries.reason}`);
  if (a.missingCredentials.length)
    lines.push(
      `- **Missing credentials:** ${a.missingCredentials.map((c) => `\`${c}\``).join(", ")}`,
    );
  lines.push("");
  return lines;
}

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
  if (s.topicScoring?.ranked.length) {
    lines.push("## Topic scoring");
    lines.push(
      "_Weights: demand 30 · impressions 25 · gap 20 · evidence 15 · seasonality 10 (components 0–1)._",
    );
    for (const c of s.topicScoring.caveats) lines.push(`- ⚠️ ${c}`);
    lines.push(
      "",
      "| # | Topic | Category | Score | D | I | G | E | S |",
      "|---|---|---|---|---|---|---|---|---|",
    );
    s.topicScoring.ranked.forEach((t, i) => {
      const c = t.components;
      lines.push(
        `| ${i + 1} | ${t.title.replace(/\|/g, "/")} | ${t.category} | ${t.total} | ${c.demand} | ${c.impressions} | ${c.gap} | ${c.evidence} | ${c.seasonality} |`,
      );
    });
    lines.push("");
  }
  if (s.rejectedTopics.length) {
    lines.push("## Rejected topics");
    for (const t of s.rejectedTopics) lines.push(`- ${t.title} — ${t.reason}`);
    lines.push("");
  }
  if (s.analytics) lines.push(...analyticsLines(s.analytics));
  if (s.errors.length) lines.push(`## Errors\n${s.errors.map((e) => `- ${e}`).join("\n")}\n`);
  if (s.warnings.length) lines.push(`## Warnings\n${s.warnings.map((w) => `- ${w}`).join("\n")}\n`);
  lines.push("---");
  const cost = s.estimatedCostUsd ?? 0;
  const costNote =
    cost > 0
      ? `Estimated model spend: ≤ $${cost.toFixed(2)} worst-case (${s.model})`
      : `Infrastructure cost: $0 (free model via ${s.model}; free RSS/API sources)`;
  lines.push(
    `_${costNote}. AI-assisted content with automated evidence and safety checks — not physician-reviewed._`,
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
