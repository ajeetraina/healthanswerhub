/**
 * Agent 2 helper — Trend discovery (deterministic fetch part).
 *
 * Pulls REAL items from the free RSS/news feeds in automation/config/sources.yaml
 * (Google Trends, Google News Health, Google autocomplete, WHO, CDC, BBC, ...)
 * and emits them as raw trend signals. It never fabricates search volumes or
 * keyword difficulty — it only reports what the feeds actually returned, with
 * source URLs and dates. The LLM discovery agent turns these signals into
 * candidate topics (topic.schema.json); this script keeps the factual layer
 * deterministic and injection-free (only titles/links/dates are extracted).
 *
 *   bun automation/scripts/discover-trends.ts [--limit 90]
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
  format: "rss" | "who-odata" | "google-suggest";
  /** Keep only items whose title looks health-related (general trend feeds). */
  healthOnly?: boolean;
  /** Google News titles end in " - Publisher"; drop it so term matching sees the story. */
  stripPublisher?: boolean;
};

// Google's own "what people search" signal: autocomplete completions for
// health question stems. Each completion is a phrase real users type into
// Google right now — a demand signal (no volume implied), and naturally
// evergreen ("symptoms of dengue"), which suits patient-education topics.
export const SUGGEST_SEEDS = [
  "symptoms of",
  "home remedies for",
  "how to reduce",
  "how to lower",
  "what causes",
  "signs of",
  "best foods for",
  "how to treat",
  "foods to avoid with",
];
const suggestUrl = (gl: string) =>
  `https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=${gl}&q=`;

// The Google Trends daily RSS is ~10 general searches (sports, films, phones)
// and ignores any category filter, so without this filter its health items —
// when there are any — were drowned out and non-health noise reached discovery.
const HEALTH_TERMS =
  /\b(health|healthy|disease|virus|viral|flu|influenza|covid|corona|rsv|fever|cough|cold|cancer|tumou?r|diabet\w*|insulin|heart|cardiac|stroke|symptoms?|vaccin\w*|measles|mpox|dengue|malaria|chikungunya|nipah|cholera|typhoid|tuberculosis|tb|hepatitis|infection|outbreak|pandemic|epidemic|hospital|doctor|medic\w*|drug|pill|tablet|blood|sugar|pressure|bp|cholesterol|thyroid|kidney|liver|lung|asthma|allerg\w*|pregnan\w*|period|menstrua\w*|pcos|diet|nutrition|vitamin|protein|weight|obesity|ozempic|wegovy|semaglutide|tirzepatide|sleep|mental|anxiety|depression|suicide|adhd|autism|dementia|alzheimer\w*|parkinson\w*|pollution|aqi|smog|heatwave|heat stroke|dehydration|ayurved\w*|yoga|fitness|exercise|gut|bloating|acidity|migraine|headache|skin|hair loss|eye|vision|dental|tooth|bone|arthritis|ivf|fertility|who|cdc|icmr|aiims|nhs|fda)\b/i;

export function isHealthRelated(title: string): boolean {
  return HEALTH_TERMS.test(title);
}
const FEEDS: Feed[] = [
  {
    id: "google-trends-india",
    url: "https://trends.google.com/trending/rss?geo=IN",
    geo: "IN",
    kind: "trend-index",
    format: "rss",
    healthOnly: true,
  },
  {
    id: "google-trends-us",
    url: "https://trends.google.com/trending/rss?geo=US",
    geo: "US",
    kind: "trend-index",
    format: "rss",
    healthOnly: true,
  },
  // Google News "Health" topic: the health stories trending on Google News
  // right now (~70 items each). Follows a 302 to the topic URL.
  {
    id: "google-news-health-india",
    url: "https://news.google.com/rss/headlines/section/topic/HEALTH?hl=en-IN&gl=IN&ceid=IN:en",
    geo: "IN",
    kind: "news",
    format: "rss",
    stripPublisher: true,
  },
  {
    id: "google-news-health-us",
    url: "https://news.google.com/rss/headlines/section/topic/HEALTH?hl=en-US&gl=US&ceid=US:en",
    geo: "US",
    kind: "news",
    format: "rss",
    stripPublisher: true,
  },
  {
    id: "google-suggest-india",
    url: suggestUrl("in"),
    geo: "IN",
    kind: "search-suggest",
    format: "google-suggest",
  },
  {
    id: "google-suggest-us",
    url: suggestUrl("us"),
    geo: "US",
    kind: "search-suggest",
    format: "google-suggest",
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

/**
 * "trend-index" = relative popularity band (never a volume); "news" = coverage
 * only; "search-suggest" = a Google autocomplete phrase (people search it; no
 * volume implied).
 */
export type SignalKind = "trend-index" | "news" | "search-suggest";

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

export function parseItems(
  feed: Pick<Feed, "id" | "geo" | "kind" | "healthOnly" | "stripPublisher">,
  xml: string,
): TrendSignal[] {
  const blocks = xml.split(/<item[\s>]/i).slice(1);
  return blocks
    .map((b) => {
      const approx = extract("ht:approx_traffic", b);
      const raw = decodeEntities(extract("title", b));
      return {
        feed: feed.id,
        title: feed.stripPublisher
          ? stripPublisher(raw, decodeEntities(extract("source", b)))
          : raw,
        link: extract("link", b) || extract("guid", b),
        date: extract("pubDate", b),
        geo: feed.geo,
        kind: feed.kind,
        ...(approx ? { approxTraffic: approx } : {}),
      };
    })
    .filter((s) => s.title && (!feed.healthOnly || isHealthRelated(s.title)));
}

/** "Story title - Publisher" → "Story title" (publisher from <source> when present). */
export function stripPublisher(title: string, source: string): string {
  if (source && title.endsWith(` - ${source}`)) return title.slice(0, -(source.length + 3)).trim();
  const i = title.lastIndexOf(" - ");
  return i > 0 ? title.slice(0, i).trim() : title;
}

function decodeEntities(t: string): string {
  return t
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

/** Google autocomplete (client=firefox) → `[query, [completions...]]`. */
export function parseSuggest(
  feed: Pick<Feed, "id" | "geo" | "kind">,
  seed: string,
  json: string,
): TrendSignal[] {
  const data = JSON.parse(json) as unknown;
  const list = Array.isArray(data) && Array.isArray(data[1]) ? (data[1] as unknown[]) : [];
  return list
    .filter((q): q is string => typeof q === "string" && q.trim().length > seed.length)
    .map((q) => ({
      feed: feed.id,
      title: q.trim(),
      link: `https://www.google.com/search?q=${encodeURIComponent(q.trim())}`,
      date: new Date().toISOString().slice(0, 10),
      geo: feed.geo,
      kind: feed.kind,
    }));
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

async function fetchText(fetchImpl: typeof fetch, url: string): Promise<string> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), LIMITS.fetchTimeoutMs);
  try {
    const res = await fetchImpl(url, {
      signal: ctrl.signal,
      redirect: "follow",
      headers: {
        "user-agent": "HealthAnswerHub-ContentBot/1.0 (+https://healthanswerhub.com)",
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

export async function discoverTrends(
  limit = 90,
  fetchImpl: typeof fetch = fetch,
  feeds: Feed[] = FEEDS,
): Promise<{ signals: TrendSignal[]; errors: string[] }> {
  const fetchedAt = new Date().toISOString();
  const perFeed = new Map<string, TrendSignal[]>();
  const errors: string[] = [];
  await Promise.all(
    feeds.map(async (feed) => {
      try {
        let items: TrendSignal[];
        if (feed.format === "google-suggest") {
          // One request per seed; a failed seed is skipped, all failing is an error.
          const results = await Promise.allSettled(
            SUGGEST_SEEDS.map(async (seed) =>
              parseSuggest(
                feed,
                seed,
                await fetchText(fetchImpl, feed.url + encodeURIComponent(seed)),
              ),
            ),
          );
          const ok = results.filter((r) => r.status === "fulfilled");
          if (!ok.length) throw (results[0] as PromiseRejectedResult).reason;
          // Interleave across seeds so every question stem is represented.
          const lists = ok.map((r) => (r as PromiseFulfilledResult<TrendSignal[]>).value);
          items = [];
          for (let i = 0; lists.some((l) => i < l.length); i++)
            for (const l of lists) if (i < l.length) items.push(l[i]);
        } else {
          const text = await fetchText(fetchImpl, feed.url);
          items = feed.format === "who-odata" ? parseWhoNews(feed, text) : parseItems(feed, text);
        }
        const seen = new Set<string>();
        perFeed.set(
          feed.id,
          items
            .filter((i) => !seen.has(i.title.toLowerCase()) && seen.add(i.title.toLowerCase()))
            .map((i) => ({ ...i, fetchedAt })),
        );
      } catch (e) {
        errors.push(`${feed.id}: ${(e as Error).message}`);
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
  const limit = limitIdx !== -1 ? Number(process.argv[limitIdx + 1]) : 90;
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
