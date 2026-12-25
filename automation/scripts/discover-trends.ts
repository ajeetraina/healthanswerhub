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
// These are TREND SIGNALS ONLY — not medical evidence. Citations are drawn
// separately from sources.yaml `authoritative_hosts` via verify-sources.ts.
// The previous WHO/CDC/NHS/MedlinePlus "news" feeds were all dead or frozen
// (WHO served items from 2020, NHS → HTTP 410, MedlinePlus → 404, CDC → empty),
// which starved the pipeline and kept it publishing nothing. Replaced with
// live, standard-RSS health feeds verified fresh.
//
// Each feed records its geography and whether it is a TREND INDEX (Google
// Trends' "approx traffic" bucket — a relative popularity band, NOT a search
// volume) or a NEWS signal (an article exists; no demand magnitude implied).
// WHO's legacy news RSS is frozen at 2020, so WHO news comes from its public
// OData JSON API instead (verified fresh, keyless, bot-friendly).
type Feed = {
  id: string;
  url: string;
  geo: string;
  kind: SignalKind;
  format: "rss" | "who-odata";
};
const FEEDS: Feed[] = [
  {
    id: "google-trends-india",
    url: "https://trends.google.com/trending/rss?geo=IN",
    geo: "IN",
    kind: "trend-index",
    format: "rss",
  },
  {
    id: "google-trends-us",
    url: "https://trends.google.com/trending/rss?geo=US",
    geo: "US",
    kind: "trend-index",
    format: "rss",
  },
  {
    id: "who-news",
    url:
      "https://www.who.int/api/news/newsitems?$orderby=PublicationDateAndTime%20desc&$top=25" +
      "&$select=Title,PublicationDateAndTime,ItemDefaultUrl",
    geo: "global",
    kind: "news",
    format: "who-odata",
  },
  {
    id: "cdc-newsroom",
    url: "https://tools.cdc.gov/api/v2/resources/media/132608.rss",
    geo: "US",
    kind: "news",
    format: "rss",
  },
  {
    id: "bbc-health",
    url: "https://feeds.bbci.co.uk/news/health/rss.xml",
    geo: "UK",
    kind: "news",
    format: "rss",
  },
  {
    id: "sciencedaily-health",
    url: "https://www.sciencedaily.com/rss/health_medicine.xml",
    geo: "global",
    kind: "news",
    format: "rss",
  },
  {
    id: "nyt-health",
    url: "https://rss.nytimes.com/services/xml/rss/nyt/Health.xml",
    geo: "US",
    kind: "news",
    format: "rss",
  },
];

/** "trend-index" = relative popularity band (never a volume); "news" = coverage only. */
export type SignalKind = "trend-index" | "news";

export type TrendSignal = {
  feed: string;
  title: string;
  link: string;
  date: string;
  geo?: string;
  kind?: SignalKind;
  /** Google Trends approx-traffic band (e.g. "200+"), an index — NOT search volume. */
  approxTraffic?: string;
  fetchedAt?: string;
};

function extract(tag: string, xml: string): string {
  const cdata = new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]></${tag}>`, "i").exec(xml);
  if (cdata) return cdata[1].trim();
  const plain = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i").exec(xml);
  return plain ? plain[1].replace(/<[^>]+>/g, "").trim() : "";
}

export function parseItems(feed: Pick<Feed, "id" | "geo" | "kind">, xml: string): TrendSignal[] {
  const blocks = xml.split(/<item[\s>]/i).slice(1);
  return blocks
    .map((b) => {
      const approx = extract("ht:approx_traffic", b);
      return {
        feed: feed.id,
        title: extract("title", b),
        link: extract("link", b) || extract("guid", b),
        date: extract("pubDate", b),
        geo: feed.geo,
        kind: feed.kind,
        ...(approx ? { approxTraffic: approx } : {}),
      };
    })
    .filter((s) => s.title);
}

/** WHO newsitems OData → signals (links resolved against who.int/news/item). */
export function parseWhoNews(feed: Pick<Feed, "id" | "geo" | "kind">, json: string): TrendSignal[] {
  const value = (JSON.parse(json) as { value?: Record<string, string>[] }).value ?? [];
  return value
    .filter((v) => typeof v.Title === "string" && v.Title.trim())
    .map((v) => ({
      feed: feed.id,
      title: v.Title.trim(),
      link: v.ItemDefaultUrl ? `https://www.who.int/news/item${v.ItemDefaultUrl}` : "",
      date: v.PublicationDateAndTime ?? "",
      geo: feed.geo,
      kind: feed.kind,
    }));
}

export async function discoverTrends(
  limit = 40,
  fetchImpl: typeof fetch = fetch,
  feeds: Feed[] = FEEDS,
): Promise<{ signals: TrendSignal[]; errors: string[] }> {
  const fetchedAt = new Date().toISOString();
  const perFeed = new Map<string, TrendSignal[]>();
  const errors: string[] = [];
  await Promise.all(
    feeds.map(async (feed) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), LIMITS.fetchTimeoutMs);
      try {
        const res = await fetchImpl(feed.url, {
          signal: ctrl.signal,
          headers: {
            "user-agent": "HealthAnswerHub-ContentBot/1.0 (+https://healthanswerhub.com)",
          },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        const items =
          feed.format === "who-odata" ? parseWhoNews(feed, text) : parseItems(feed, text);
        perFeed.set(
          feed.id,
          items.map((i) => ({ ...i, fetchedAt })),
        );
      } catch (e) {
        errors.push(`${feed.id}: ${(e as Error).message}`);
      } finally {
        clearTimeout(timer);
      }
    }),
  );
  // Interleave round-robin across feeds (in declared order) so no single large
  // or fast-resolving feed crowds the others out of the `limit` cap — every
  // feed stays represented, which keeps topic discovery diverse.
  const signals: TrendSignal[] = [];
  for (let i = 0; signals.length < limit; i++) {
    let advanced = false;
    for (const feed of feeds) {
      const items = perFeed.get(feed.id);
      if (items && i < items.length) {
        signals.push(items[i]);
        advanced = true;
        if (signals.length >= limit) break;
      }
    }
    if (!advanced) break;
  }
  return { signals, errors };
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
