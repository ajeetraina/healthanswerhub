/**
 * Read-only analytics layer tests (Growth Engine v2). All network is injected —
 * no real credentials, no live calls. Asserts graceful missing-credential
 * behaviour (the issue's "report, never fabricate"), correct parsing/aggregation,
 * the service-account JWT shape, and weekly-report rendering incl. gaps.
 */
import { generateKeyPairSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import { fetchCloudflareTraffic } from "../analytics/cloudflare";
import { fetchSearchAnalytics, signJwt } from "../analytics/search-console";
import { collectAnalytics } from "../analytics/collect";
import { renderWeekly, sitemapUrlCount, type WeeklyReport } from "../scripts/weekly-report";
import type { AnalyticsSnapshot } from "../analytics/types";

const NOW = new Date("2026-12-16T00:00:00.000Z");
const ok = (body: unknown) =>
  ({
    ok: true,
    status: 200,
    json: async () => body,
    text: async () => JSON.stringify(body),
  }) as Response;
const httpErr = (status: number) =>
  ({ ok: false, status, json: async () => ({}), text: async () => "" }) as Response;

describe("Cloudflare analytics", () => {
  it("reports a gap when the token is missing (never fabricates)", async () => {
    const r = await fetchCloudflareTraffic({ env: {} as NodeJS.ProcessEnv, now: NOW });
    expect(r.available).toBe(false);
    if (!r.available) expect(r.reason).toMatch(/CF_ANALYTICS_API_TOKEN not set/);
  });

  it("aggregates day groups into a window total", async () => {
    const graphql = ok({
      data: {
        viewer: {
          zones: [
            {
              httpRequests1dGroups: [
                {
                  sum: {
                    requests: 1000,
                    pageViews: 700,
                    countryMap: [{ clientCountryName: "IN", requests: 600 }],
                    responseStatusMap: [{ edgeResponseStatus: 200, requests: 950 }],
                  },
                  uniq: { uniques: 400 },
                },
                {
                  sum: {
                    requests: 500,
                    pageViews: 300,
                    countryMap: [{ clientCountryName: "IN", requests: 250 }],
                    responseStatusMap: [{ edgeResponseStatus: 200, requests: 480 }],
                  },
                  uniq: { uniques: 200 },
                },
              ],
            },
          ],
        },
      },
    });
    const r = await fetchCloudflareTraffic({
      env: { CF_ANALYTICS_API_TOKEN: "t", CLOUDFLARE_ZONE_ID: "zone123" } as NodeJS.ProcessEnv,
      now: NOW,
      fetchFn: (async () => graphql) as typeof fetch,
    });
    expect(r.available).toBe(true);
    if (r.available) {
      expect(r.data.requests).toBe(1500);
      expect(r.data.pageViews).toBe(1000);
      expect(r.data.uniques).toBe(600);
      expect(r.data.nonPageviewRequests).toBe(500);
      expect(r.data.topCountries[0]).toEqual({ country: "IN", requests: 850 });
      expect(r.coverage).toMatch(/httpRequests1dGroups/);
    }
  });

  it("surfaces a GraphQL error as an explicit gap", async () => {
    const r = await fetchCloudflareTraffic({
      env: { CF_ANALYTICS_API_TOKEN: "t", CLOUDFLARE_ZONE_ID: "z" } as NodeJS.ProcessEnv,
      now: NOW,
      fetchFn: (async () => ok({ errors: [{ message: "Authentication error" }] })) as typeof fetch,
    });
    expect(r.available).toBe(false);
    if (!r.available) expect(r.reason).toMatch(/Authentication error/);
  });

  it("treats a non-2xx as a gap, not a crash", async () => {
    const r = await fetchCloudflareTraffic({
      env: { CF_ANALYTICS_API_TOKEN: "t", CLOUDFLARE_ZONE_ID: "z" } as NodeJS.ProcessEnv,
      now: NOW,
      fetchFn: (async () => httpErr(403)) as typeof fetch,
    });
    expect(r.available).toBe(false);
    if (!r.available) expect(r.reason).toMatch(/HTTP 403/);
  });
});

describe("Search Console", () => {
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  const saJson = JSON.stringify({
    client_email: "bot@proj.iam.gserviceaccount.com",
    private_key: pem,
  });

  it("reports a gap when the service account is missing", async () => {
    const r = await fetchSearchAnalytics({
      dimension: "query",
      env: {} as NodeJS.ProcessEnv,
      now: NOW,
    });
    expect(r.available).toBe(false);
    if (!r.available) expect(r.reason).toMatch(/GSC_SA_JSON not set/);
  });

  it("rejects malformed service-account JSON gracefully", async () => {
    const r = await fetchSearchAnalytics({
      dimension: "query",
      env: { GSC_SA_JSON: "{not json" } as NodeJS.ProcessEnv,
      now: NOW,
    });
    expect(r.available).toBe(false);
    if (!r.available) expect(r.reason).toMatch(/not valid service-account JSON/);
  });

  it("signs a 3-part RS256 JWT", () => {
    const jwt = signJwt({ client_email: "a@b.com", private_key: pem }, NOW);
    expect(jwt.split(".")).toHaveLength(3);
    const header = JSON.parse(Buffer.from(jwt.split(".")[0], "base64url").toString());
    expect(header).toEqual({ alg: "RS256", typ: "JWT" });
  });

  it("exchanges a token and parses query rows + weighted totals", async () => {
    const calls: string[] = [];
    const fetchFn = (async (url: string) => {
      calls.push(url);
      if (url.includes("oauth2")) return ok({ access_token: "ya29.test" });
      return ok({
        rows: [
          { keys: ["fatty liver"], clicks: 10, impressions: 100, ctr: 0.1, position: 5 },
          { keys: ["healthanswerhub"], clicks: 20, impressions: 50, ctr: 0.4, position: 1 },
        ],
      });
    }) as unknown as typeof fetch;
    const r = await fetchSearchAnalytics({
      dimension: "query",
      env: { GSC_SA_JSON: saJson } as NodeJS.ProcessEnv,
      now: NOW,
      fetchFn,
    });
    expect(calls[0]).toContain("oauth2");
    expect(r.available).toBe(true);
    if (r.available) {
      expect(r.data.totals.clicks).toBe(30);
      expect(r.data.totals.impressions).toBe(150);
      // weighted avg position = (5*100 + 1*50)/150 = 3.67
      expect(r.data.totals.position).toBeCloseTo(3.67, 1);
    }
  });
});

describe("collectAnalytics", () => {
  it("records both missing credentials and keeps engagement explicit", async () => {
    const snap = await collectAnalytics({ env: {} as NodeJS.ProcessEnv, now: NOW });
    expect(snap.missingCredentials).toContain("CF_ANALYTICS_API_TOKEN");
    expect(snap.missingCredentials).toContain("GSC_SA_JSON");
    expect(snap.engagement.available).toBe(false);
    expect(snap.cloudflare.available).toBe(false);
  });
});

describe("weekly report", () => {
  it("counts sitemap URLs from the generated public/sitemap.xml", () => {
    expect(sitemapUrlCount()).toBeGreaterThan(10);
  });

  const avail = <T>(
    data: T,
    coverage = "cov",
  ): { available: true; data: T; coverage: string; sampledAt: string } => ({
    available: true,
    data,
    coverage,
    sampledAt: NOW.toISOString(),
  });
  const gsc = (impr: number) =>
    avail({
      siteUrl: "https://healthanswerhub.com/",
      startDate: "a",
      endDate: "b",
      dimension: "query",
      rows: [
        { keys: ["fatty liver"], clicks: 5, impressions: impr, ctr: 0.05, position: 8 },
        { keys: ["healthanswerhub"], clicks: 9, impressions: 40, ctr: 0.2, position: 1.2 },
      ],
      totals: { clicks: 14, impressions: impr + 40, ctr: 0.1, position: 5 },
    });
  const snap = (impr: number): AnalyticsSnapshot => ({
    date: "2026-12-16",
    generatedAt: NOW.toISOString(),
    windowDays: 7,
    cloudflare: avail({
      since: "a",
      until: "b",
      requests: 1500,
      pageViews: 1000,
      uniques: 600,
      nonPageviewRequests: 500,
      topCountries: [{ country: "IN", requests: 850 }],
      topStatus: [{ status: 200, requests: 1430 }],
    }),
    searchConsoleQueries: gsc(impr),
    searchConsolePages: avail({
      siteUrl: "x",
      startDate: "a",
      endDate: "b",
      dimension: "page",
      rows: [
        { keys: ["/blog/x/"], clicks: 1, impressions: 10, ctr: 0.1, position: 9 },
        { keys: ["/blog/y/"], clicks: 0, impressions: 3, ctr: 0, position: 20 },
      ],
      totals: { clicks: 1, impressions: 13, ctr: 0.08, position: 12 },
    }),
    engagement: { available: false, reason: "not deployed" },
    missingCredentials: [],
  });

  it("renders 7/28 tables, branded impressions, top queries and the indexing proxy", () => {
    const report: WeeklyReport = {
      date: "2026-12-16",
      sitemapUrls: 95,
      week: snap(100),
      month: snap(500),
    };
    const md = renderWeekly(report);
    expect(md).toContain("Weekly Growth Report");
    expect(md).toContain("| 7-day |");
    expect(md).toContain("| 28-day |");
    expect(md).toContain("Branded-search impressions:** 7-day 40, 28-day 40");
    expect(md).toContain("URLs with search impressions");
    expect(md).toContain("Top queries (28-day)");
    expect(md).toContain("fatty liver");
  });

  it("renders explicit gaps when sources are unavailable", () => {
    const empty: AnalyticsSnapshot = {
      ...snap(0),
      cloudflare: { available: false, reason: "CF_ANALYTICS_API_TOKEN not set" },
      searchConsoleQueries: { available: false, reason: "GSC_SA_JSON not set" },
      searchConsolePages: { available: false, reason: "GSC_SA_JSON not set" },
      missingCredentials: ["CF_ANALYTICS_API_TOKEN", "GSC_SA_JSON"],
    };
    const md = renderWeekly({ date: "2026-12-16", sitemapUrls: 95, week: empty, month: empty });
    expect(md).toMatch(/Search Console unavailable: GSC_SA_JSON not set/);
    expect(md).toMatch(/Cloudflare analytics unavailable: CF_ANALYTICS_API_TOKEN not set/);
    expect(md).toContain("Missing credentials");
  });
});
