/**
 * Weekly growth report (read-only). Compares trailing 7-day vs 28-day windows
 * of Search Console + Cloudflare data, surfaces top queries, branded-search
 * impressions, an honest indexing proxy, and the chatbot/contributor engagement
 * gaps. Writes automation/state/weekly-report-<date>.{json,md} for upload as a
 * private workflow artifact.
 *
 * Measures real deltas (indexed URLs, impressions, clicks, engagement,
 * conversions). Makes NO ranking guarantees and fabricates nothing — missing
 * sources render as explicit gaps.
 *
 *   bun automation/scripts/weekly-report.ts
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { collectAnalytics } from "../analytics/collect";
import type { AnalyticsSnapshot, GscSearchAnalytics, SourceResult } from "../analytics/types";
import { ORIGIN, PATHS, REPO_ROOT, today } from "./policy";

const BRAND = /health\s*answer\s*hub/i;

/** Count <loc> entries in the generated sitemap (public URL surface). */
export function sitemapUrlCount(repoRoot = REPO_ROOT): number {
  const p = join(repoRoot, "public", "sitemap.xml");
  if (!existsSync(p)) return 0;
  return (readFileSync(p, "utf8").match(/<loc>/g) ?? []).length;
}

function brandImpressions(q: SourceResult<GscSearchAnalytics>): number | null {
  if (!q.available) return null;
  return q.data.rows
    .filter((r) => BRAND.test(r.keys[0] ?? ""))
    .reduce((n, r) => n + r.impressions, 0);
}

/** Pages that received >=1 search impression — an indexing+discovery proxy
 * (true index status needs the per-URL URL Inspection API, out of scope here). */
function pagesWithImpressions(p: SourceResult<GscSearchAnalytics>): number | null {
  if (!p.available) return null;
  return p.data.rows.filter((r) => r.impressions > 0).length;
}

export type WeeklyReport = {
  date: string;
  sitemapUrls: number;
  week: AnalyticsSnapshot;
  month: AnalyticsSnapshot;
};

export function renderWeekly(r: WeeklyReport): string {
  const L: string[] = [];
  const num = (n: number) => n.toLocaleString("en-US");
  L.push(`# Weekly Growth Report — ${r.date}`);
  L.push("");
  L.push(`Site: ${ORIGIN} · Public URLs in sitemap: **${r.sitemapUrls}**`);
  L.push("");
  L.push(
    "> Measures actual deltas in indexing/impressions/clicks/engagement. No ranking guarantees.",
  );
  L.push("");

  // Search Console
  L.push("## Search performance (Search Console)");
  const q7 = r.week.searchConsoleQueries;
  const q28 = r.month.searchConsoleQueries;
  if (q7.available && q28.available) {
    const t7 = q7.data.totals;
    const t28 = q28.data.totals;
    L.push("| Window | Clicks | Impressions | CTR | Avg position |");
    L.push("|---|---:|---:|---:|---:|");
    L.push(
      `| 7-day | ${num(t7.clicks)} | ${num(t7.impressions)} | ${(t7.ctr * 100).toFixed(2)}% | ${t7.position.toFixed(1)} |`,
    );
    L.push(
      `| 28-day | ${num(t28.clicks)} | ${num(t28.impressions)} | ${(t28.ctr * 100).toFixed(2)}% | ${t28.position.toFixed(1)} |`,
    );
    L.push("");
    const brand7 = brandImpressions(q7);
    const brand28 = brandImpressions(q28);
    L.push(`- **Branded-search impressions:** 7-day ${brand7 ?? "—"}, 28-day ${brand28 ?? "—"}`);
    const pages = pagesWithImpressions(r.month.searchConsolePages);
    L.push(
      `- **URLs with search impressions (28-day, indexing proxy):** ${pages ?? "—"} of ${r.sitemapUrls} sitemap URLs`,
    );
    L.push("");
    L.push("### Top queries (28-day)");
    const top = [...q28.data.rows].sort((a, b) => b.impressions - a.impressions).slice(0, 10);
    L.push("| Query | Impr. | Clicks | CTR | Pos |");
    L.push("|---|---:|---:|---:|---:|");
    for (const row of top)
      L.push(
        `| ${row.keys[0]} | ${num(row.impressions)} | ${num(row.clicks)} | ${(row.ctr * 100).toFixed(1)}% | ${row.position.toFixed(1)} |`,
      );
  } else {
    L.push(
      `_Search Console unavailable: ${(!q7.available && q7.reason) || (!q28.available && q28.reason)}_`,
    );
  }
  L.push("");

  // Cloudflare traffic
  L.push("## Traffic (Cloudflare)");
  const c7 = r.week.cloudflare;
  const c28 = r.month.cloudflare;
  if (c7.available && c28.available) {
    L.push("| Window | Page views (human≈) | Requests (incl. bots) | Uniques |");
    L.push("|---|---:|---:|---:|");
    L.push(
      `| 7-day | ${num(c7.data.pageViews)} | ${num(c7.data.requests)} | ${num(c7.data.uniques)} |`,
    );
    L.push(
      `| 28-day | ${num(c28.data.pageViews)} | ${num(c28.data.requests)} | ${num(c28.data.uniques)} |`,
    );
    L.push("");
    L.push(
      `- **Top countries (28-day):** ${
        c28.data.topCountries
          .slice(0, 5)
          .map((x) => `${x.country} ${num(x.requests)}`)
          .join(", ") || "—"
      }`,
    );
    L.push(`- _Coverage: ${c28.coverage}_`);
  } else {
    L.push(
      `_Cloudflare analytics unavailable: ${(!c7.available && c7.reason) || (!c28.available && c28.reason)}_`,
    );
  }
  L.push("");

  // Engagement + conversions
  L.push("## Chatbot engagement & contributor conversions");
  if (r.week.engagement.available) {
    for (const [k, v] of Object.entries(r.week.engagement.data)) L.push(`- ${k}: ${num(v)}`);
  } else {
    L.push(`_Unavailable: ${r.week.engagement.reason}_`);
  }
  L.push("");

  if (r.week.missingCredentials.length) {
    L.push("## Missing credentials");
    for (const c of r.week.missingCredentials)
      L.push(`- \`${c}\` — integration ready; add the secret to activate.`);
    L.push("");
  }
  L.push("---");
  L.push("_Read-only analytics. No personal data or raw health queries are collected._");
  return L.join("\n");
}

export async function buildWeeklyReport(opts: { now?: Date } = {}): Promise<{
  report: WeeklyReport;
  markdown: string;
}> {
  const [week, month] = await Promise.all([
    collectAnalytics({ windowDays: 7, now: opts.now }),
    collectAnalytics({ windowDays: 28, now: opts.now }),
  ]);
  const report: WeeklyReport = { date: today(), sitemapUrls: sitemapUrlCount(), week, month };
  return { report, markdown: renderWeekly(report) };
}

if (import.meta.main) {
  const { report, markdown } = await buildWeeklyReport();
  mkdirSync(PATHS.state, { recursive: true });
  writeFileSync(
    join(PATHS.state, `weekly-report-${report.date}.json`),
    JSON.stringify(report, null, 2) + "\n",
  );
  writeFileSync(join(PATHS.state, `weekly-report-${report.date}.md`), markdown + "\n");
  console.log(markdown);
  if (process.env.GITHUB_STEP_SUMMARY) {
    try {
      writeFileSync(process.env.GITHUB_STEP_SUMMARY, markdown + "\n", { flag: "a" });
    } catch {
      /* non-fatal */
    }
  }
}
