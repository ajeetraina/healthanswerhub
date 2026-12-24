/**
 * Daily analytics collector (read-only). Pulls Cloudflare traffic and Search
 * Console query/page performance for a trailing window, records which
 * credentials were missing, and writes automation/state/analytics-<date>.json.
 *
 * Never throws on missing credentials or a failed call — each source degrades to
 * { available:false, reason } so the daily/weekly reports can show the gap
 * explicitly. No raw health queries or personal data are collected.
 *
 *   bun automation/analytics/collect.ts [--window 7]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PATHS, today } from "../scripts/policy";
import { fetchCloudflareTraffic } from "./cloudflare";
import { fetchSearchAnalytics } from "./search-console";
import type { AnalyticsSnapshot } from "./types";

export async function collectAnalytics(
  opts: {
    env?: NodeJS.ProcessEnv;
    windowDays?: number;
    now?: Date;
  } = {},
): Promise<AnalyticsSnapshot> {
  const env = opts.env ?? process.env;
  const windowDays = opts.windowDays ?? 7;
  const now = opts.now ?? new Date();

  const [cloudflare, searchConsoleQueries, searchConsolePages] = await Promise.all([
    fetchCloudflareTraffic({ env, windowDays, now }),
    fetchSearchAnalytics({ dimension: "query", env, windowDays, now }),
    fetchSearchAnalytics({ dimension: "page", env, windowDays, now }),
  ]);

  // Chatbot/contributor aggregate events are collected via Cloudflare Web
  // Analytics custom events in a later PR; until deployed, mark explicitly.
  const engagement = {
    available: false as const,
    // Site code emits aggregate events via Cloudflare Zaraz (src/lib/engagement.ts)
    // once Zaraz is enabled on the zone. Zaraz Monitoring counts are dashboard-only
    // (no documented API), so they are reported as a gap here, never estimated.
    reason:
      "chatbot/contributor events are sent via Cloudflare Zaraz when enabled on the zone; " +
      "counts are visible in the Cloudflare dashboard (Zaraz → Monitoring → Events) but have " +
      "no documented read API, so they are not ingested",
  };

  const missingCredentials: string[] = [];
  if (!cloudflare.available && /not set/.test(cloudflare.reason))
    missingCredentials.push("CF_ANALYTICS_API_TOKEN");
  if (!searchConsoleQueries.available && /GSC_SA_JSON not set/.test(searchConsoleQueries.reason))
    missingCredentials.push("GSC_SA_JSON");

  return {
    date: today(),
    generatedAt: now.toISOString(),
    windowDays,
    cloudflare,
    searchConsoleQueries,
    searchConsolePages,
    engagement,
    missingCredentials,
  };
}

export function writeSnapshot(snapshot: AnalyticsSnapshot): string {
  mkdirSync(PATHS.state, { recursive: true });
  const out = join(PATHS.state, `analytics-${snapshot.date}.json`);
  writeFileSync(out, JSON.stringify(snapshot, null, 2) + "\n");
  return out;
}

if (import.meta.main) {
  const wIdx = process.argv.indexOf("--window");
  const windowDays = wIdx !== -1 ? Number(process.argv[wIdx + 1]) : 7;
  const snapshot = await collectAnalytics({ windowDays });
  const out = writeSnapshot(snapshot);
  const status = (label: string, r: { available: boolean; reason?: string }) =>
    console.log(`  ${r.available ? "✓" : "–"} ${label}${r.available ? "" : ` (${r.reason})`}`);
  console.log(`Analytics snapshot (${windowDays}-day window):`);
  status("Cloudflare traffic", snapshot.cloudflare);
  status("Search Console — queries", snapshot.searchConsoleQueries);
  status("Search Console — pages", snapshot.searchConsolePages);
  status("Engagement events", snapshot.engagement);
  if (snapshot.missingCredentials.length)
    console.log(`  missing credentials: ${snapshot.missingCredentials.join(", ")}`);
  console.log(`✓ written → ${out}`);
}
