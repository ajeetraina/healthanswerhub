/**
 * Agent 2 helper — Trend discovery (deterministic fetch part).
 *
 * Pulls REAL items from the free RSS/news feeds in automation/config/sources.yaml
 * and emits them as raw trend signals. It never fabricates search volumes or
 * keyword difficulty — it only reports what the feeds actually returned, with
 * source URLs and dates. The LLM discovery agent turns these signals into
 * candidate topics (topic.schema.json); this script keeps the factual layer
 * deterministic and injection-free (only titles/links/dates are extracted).
 *
 *   bun automation/scripts/discover-trends.ts [--limit 40]
 *
 * Writes automation/state/trend-signals.json. Degrades gracefully offline:
 * unreachable feeds are recorded as errors, not fatal.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { LIMITS, PATHS } from "./policy";

// Mirrors sources.yaml `trends:` (kept inline so the script has no YAML dep).
const FEEDS: { id: string; url: string }[] = [
  { id: "google-trends-india", url: "https://trends.google.com/trending/rss?geo=IN" },
  { id: "who-news", url: "https://www.who.int/rss-feeds/news-english.xml" },
  { id: "cdc-newsroom", url: "https://tools.cdc.gov/api/v2/resources/media/404952.rss" },
  { id: "nhs-news", url: "https://www.nhs.uk/news/feed/" },
  { id: "medlineplus-updates", url: "https://medlineplus.gov/feeds/whatsnew_en.xml" },
];

export type TrendSignal = { feed: string; title: string; link: string; date: string };

function extract(tag: string, xml: string): string {
  const cdata = new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]></${tag}>`, "i").exec(xml);
  if (cdata) return cdata[1].trim();
  const plain = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i").exec(xml);
  return plain ? plain[1].replace(/<[^>]+>/g, "").trim() : "";
}

function parseItems(feedId: string, xml: string): TrendSignal[] {
  const blocks = xml.split(/<item[\s>]/i).slice(1);
  return blocks
    .map((b) => ({
      feed: feedId,
      title: extract("title", b),
      link: extract("link", b) || extract("guid", b),
      date: extract("pubDate", b) || extract("ht:approx_traffic", b) || "",
    }))
    .filter((s) => s.title);
}

export async function discoverTrends(
  limit = 40,
): Promise<{ signals: TrendSignal[]; errors: string[] }> {
  const signals: TrendSignal[] = [];
  const errors: string[] = [];
  await Promise.all(
    FEEDS.map(async (feed) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), LIMITS.fetchTimeoutMs);
      try {
        const res = await fetch(feed.url, {
          signal: ctrl.signal,
          headers: {
            "user-agent": "HealthAnswerHub-ContentBot/1.0 (+https://healthanswerhub.com)",
          },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        signals.push(...parseItems(feed.id, await res.text()));
      } catch (e) {
        errors.push(`${feed.id}: ${(e as Error).message}`);
      } finally {
        clearTimeout(timer);
      }
    }),
  );
  return { signals: signals.slice(0, limit), errors };
}

if (import.meta.main) {
  const limitIdx = process.argv.indexOf("--limit");
  const limit = limitIdx !== -1 ? Number(process.argv[limitIdx + 1]) : 40;
  const { signals, errors } = await discoverTrends(limit);
  mkdirSync(PATHS.state, { recursive: true });
  const out = join(PATHS.state, "trend-signals.json");
  writeFileSync(
    out,
    JSON.stringify({ generatedAt: new Date().toISOString(), signals, errors }, null, 2) + "\n",
  );
  console.log(
    `✓ ${signals.length} trend signals from ${FEEDS.length - errors.length}/${FEEDS.length} feeds → ${out}`,
  );
  if (errors.length) console.warn(`! feed errors (non-fatal):\n  ${errors.join("\n  ")}`);
}
