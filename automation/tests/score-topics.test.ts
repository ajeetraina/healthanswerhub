/**
 * Weighted topic scoring + new free demand signals (issue #13 PR3).
 * No network: fetch is injected; inventory/analytics are fixtures.
 */
import { describe, expect, it } from "vitest";
import type { AnalyticsSnapshot } from "../analytics/types";
import type { Inventory } from "../scripts/audit-content";
import {
  discoverTrends,
  isHealthRelated,
  parseItems,
  parseSuggest,
  parseWhoNews,
  stripPublisher,
  SUGGEST_SEEDS,
} from "../scripts/discover-trends";
import { fetchEvidenceCounts, scoreTopics, WEIGHTS } from "../scripts/score-topics";
import { toMarkdown, type RunState } from "../scripts/generate-report";

const inventory: Inventory = {
  generatedAt: "",
  publishedCount: 3,
  categories: { diabetes: 10, "respiratory-health": 1 },
  items: [
    {
      slug: "normal-blood-sugar-levels-explained",
      title: "Normal blood sugar levels explained",
      category: "diabetes",
      tags: ["blood sugar"],
      description: "",
      canonicalUrl: "",
      intentTokens: ["normal", "blood", "sugar", "levels", "explained"],
    },
  ],
};

const asthma = {
  title: "Asthma symptoms, triggers and management",
  category: "respiratory-health",
  primaryKeyword: "asthma",
};
const diabetic = {
  title: "Diabetic foot care daily habits",
  category: "diabetes",
  primaryKeyword: "diabetic foot",
};

const noGsc = {
  searchConsoleQueries: { available: false, reason: "GSC_SA_JSON not set" },
} as unknown as AnalyticsSnapshot;

describe("scoreTopics", () => {
  it("weights sum to 1", () => {
    expect(Object.values(WEIGHTS).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });

  it("ranks by weighted total and explains each component", () => {
    const r = scoreTopics([diabetic, asthma], {
      signals: [
        { feed: "bbc-health", title: "Asthma cases rise in winter", link: "", date: "" },
        { feed: "who-news", title: "New asthma guidance", link: "", date: "" },
      ],
      inventory,
      analytics: noGsc,
      evidenceCounts: { "asthma-symptoms-triggers-and-management": 10_000 },
      month: 12,
    });
    expect(r.ranked[0].candidate).toBe(asthma);
    const a = r.ranked[0].components;
    expect(a.demand).toBeCloseTo(2 / 3, 2);
    expect(a.impressions).toBe(0);
    expect(a.gap).toBeCloseTo(0.9, 2); // 1 of max 10 in category
    expect(a.evidence).toBeCloseTo(Math.log10(10_001) / 5, 2);
    expect(a.seasonality).toBe(1); // December → respiratory-health
    expect(r.ranked[0].total).toBeCloseTo(
      100 * (0.3 * a.demand + 0.2 * a.gap + 0.15 * a.evidence + 0.1),
      0,
    );
  });

  it("never fabricates impressions: Search Console unavailable → 0 + explicit caveat", () => {
    const r = scoreTopics([asthma], { signals: [], inventory, analytics: noGsc, month: 6 });
    expect(r.ranked[0].components.impressions).toBe(0);
    expect(r.caveats.join(" ")).toMatch(/Search Console unavailable.*GSC_SA_JSON not set/);
    expect(r.caveats.join(" ")).toMatch(/PubMed evidence counts unavailable/);
  });

  it("uses Search Console query impressions when available, favouring page-2+ positions", () => {
    const gsc = {
      searchConsoleQueries: {
        available: true,
        coverage: "",
        sampledAt: "",
        data: {
          rows: [
            { keys: ["asthma triggers"], clicks: 1, impressions: 1000, ctr: 0, position: 18 },
            { keys: ["thyroid"], clicks: 1, impressions: 5000, ctr: 0, position: 3 },
          ],
        },
      },
    } as unknown as AnalyticsSnapshot;
    const r = scoreTopics([asthma], { signals: [], inventory, analytics: gsc, month: 6 });
    expect(r.ranked[0].components.impressions).toBeCloseTo(Math.log10(1001) / 4, 2);
    expect(r.caveats.join(" ")).not.toMatch(/Search Console/);
  });

  it("excludes near-duplicates of published articles with a reason", () => {
    const r = scoreTopics(
      [{ title: "Normal blood sugar levels explained", category: "diabetes" }, asthma],
      { signals: [], inventory, month: 1 },
    );
    expect(r.ranked.map((x) => x.candidate)).toEqual([asthma]);
    expect(r.excluded[0].reason).toMatch(
      /near-duplicate of published "normal-blood-sugar-levels-explained"/,
    );
  });

  it("is stable for ties (keeps discovered-before-backlog order)", () => {
    const a = { title: "Kidney stones prevention", category: "kidney-health" };
    const b = { title: "Kidney stones causes", category: "kidney-health" };
    const r = scoreTopics([a, b], { signals: [], inventory, month: 1 });
    expect(r.ranked.map((x) => x.candidate)).toEqual([a, b]);
  });
});

describe("fetchEvidenceCounts", () => {
  it("reads PubMed esearch counts and fails soft per topic", async () => {
    const f = (async (url: string) => {
      if (url.includes("asthma"))
        return new Response(JSON.stringify({ esearchresult: { count: "10589" } }));
      throw new Error("offline");
    }) as unknown as typeof fetch;
    const counts = await fetchEvidenceCounts([asthma, diabetic], f, 0);
    expect(counts).toEqual({ "asthma-symptoms-triggers-and-management": 10589 });
  });
});

describe("discover-trends sources", () => {
  it("labels Google Trends approx traffic as an index band, not a date or volume", () => {
    const [s] = parseItems(
      { id: "google-trends-us", geo: "US", kind: "trend-index" },
      "<rss><item><title>flu</title><ht:approx_traffic>200+</ht:approx_traffic><pubDate>Wed, 23 Dec 2026</pubDate></item></rss>",
    );
    expect(s).toMatchObject({
      title: "flu",
      kind: "trend-index",
      geo: "US",
      approxTraffic: "200+",
      date: "Wed, 23 Dec 2026",
    });
  });

  it("parses the WHO news OData API into linked signals", () => {
    const [s] = parseWhoNews(
      { id: "who-news", geo: "global", kind: "news" },
      JSON.stringify({
        value: [
          {
            Title: "Update",
            ItemDefaultUrl: "/23-12-2026-update",
            PublicationDateAndTime: "2026-12-23T08:55:24Z",
          },
        ],
      }),
    );
    expect(s.link).toBe("https://www.who.int/news/item/23-12-2026-update");
    expect(s.kind).toBe("news");
  });

  it("keeps only health items from general Google Trends feeds", () => {
    const xml =
      "<rss><item><title>zach ertz</title></item><item><title>dengue cases</title></item>" +
      "<item><title>galaxy s27 pro specs leak</title></item><item><title>measles outbreak</title></item></rss>";
    const items = parseItems(
      { id: "google-trends-us", geo: "US", kind: "trend-index", healthOnly: true },
      xml,
    );
    expect(items.map((i) => i.title)).toEqual(["dengue cases", "measles outbreak"]);
    expect(isHealthRelated("australian cricket")).toBe(false);
    expect(isHealthRelated("symptoms of flu")).toBe(true);
  });

  it("strips the publisher from Google News titles", () => {
    const [s] = parseItems(
      { id: "google-news-health-us", geo: "US", kind: "news", stripPublisher: true },
      "<rss><item><title>Mpox advisory issued - ABC News - Breaking News</title>" +
        '<source url="https://abc">ABC News - Breaking News</source></item></rss>',
    );
    expect(s.title).toBe("Mpox advisory issued");
    expect(stripPublisher("Flu rises - Reuters", "")).toBe("Flu rises");
  });

  it("parses Google autocomplete into search-suggest signals", () => {
    const out = parseSuggest(
      { id: "google-suggest-in", geo: "IN", kind: "search-suggest" },
      "symptoms of",
      JSON.stringify([
        "symptoms of",
        ["symptoms of", "symptoms of dengue", "symptoms of typhoid"],
        [],
      ]),
    );
    expect(out.map((o) => o.title)).toEqual(["symptoms of dengue", "symptoms of typhoid"]);
    expect(out[0]).toMatchObject({ kind: "search-suggest", geo: "IN" });
    expect(out[0].link).toContain("google.com/search?q=symptoms%20of%20dengue");
  });

  it("fetches every suggest seed and tolerates a failed seed", async () => {
    const seen: string[] = [];
    const f = (async (url: string) => {
      const q = decodeURIComponent(url.split("q=")[1]);
      seen.push(q);
      if (q === SUGGEST_SEEDS[0]) return new Response("", { status: 429 });
      return new Response(JSON.stringify([q, [`${q} x`]]));
    }) as unknown as typeof fetch;
    const { signals, errors } = await discoverTrends(50, f, [
      {
        id: "sg",
        url: "https://s?q=",
        geo: "US",
        kind: "search-suggest",
        format: "google-suggest",
      },
    ]);
    expect(seen).toHaveLength(SUGGEST_SEEDS.length);
    expect(signals).toHaveLength(SUGGEST_SEEDS.length - 1);
    expect(errors).toEqual([]);
  });

  it("a failing feed is recorded as an error, others still return", async () => {
    const f = (async (url: string) => {
      if (url.includes("bad")) return new Response("", { status: 503 });
      return new Response("<rss><item><title>ok</title></item></rss>");
    }) as unknown as typeof fetch;
    const { signals, errors } = await discoverTrends(10, f, [
      { id: "good", url: "https://good", geo: "US", kind: "news", format: "rss" },
      { id: "bad", url: "https://bad", geo: "US", kind: "news", format: "rss" },
    ]);
    expect(signals.map((s) => s.feed)).toEqual(["good"]);
    expect(signals[0].fetchedAt).toBeTruthy();
    expect(errors).toEqual(["bad: HTTP 503"]);
  });
});

describe("report", () => {
  it("renders the topic scoring table and caveats", () => {
    const md = toMarkdown({
      date: "2026-12-24",
      startedAt: "",
      finishedAt: "",
      dockerAgentVersion: "",
      model: "m",
      dryRun: true,
      candidateTopics: [],
      selectedTopics: [],
      rejectedTopics: [],
      articles: [],
      quarantined: [],
      errors: [],
      warnings: [],
      topicScoring: {
        ranked: [
          {
            title: "Asthma",
            category: "respiratory-health",
            total: 61.2,
            components: { demand: 0.667, impressions: 0, gap: 0.9, evidence: 0.8, seasonality: 1 },
            notes: [],
          },
        ],
        caveats: ["Search Console unavailable — impressions component scored 0 for every topic"],
      },
    } as RunState);
    expect(md).toContain("## Topic scoring");
    expect(md).toContain("| 1 | Asthma | respiratory-health | 61.2 | 0.667 | 0 | 0.9 | 0.8 | 1 |");
    expect(md).toContain("Search Console unavailable");
  });
});
