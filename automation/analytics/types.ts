/**
 * Shared types for the read-only analytics layer (Growth Engine v2).
 *
 * Every external source is optional. When a credential is missing or a call
 * fails, the source resolves to `{ available: false, reason }` — it is NEVER
 * fabricated and NEVER throws into the caller. Reports render the reason so a
 * missing integration is explicit, per issue #13 ("Missing credentials must be
 * reported, never fabricate data").
 */

/** Discriminated result: either real data with provenance, or an explicit gap. */
export type SourceResult<T> =
  | {
      available: true;
      data: T;
      /** Human-readable coverage + sampling note (e.g. "zone HTTP analytics, 1-day groups, unsampled"). */
      coverage: string;
      /** ISO timestamp the data was fetched. */
      sampledAt: string;
    }
  | { available: false; reason: string };

/** Cloudflare zone traffic for a window. pageViews ≈ human HTML views; requests
 * include bots/crawlers/assets — the gap is the crawler/automation proxy. */
export type CloudflareTraffic = {
  since: string;
  until: string;
  requests: number;
  pageViews: number;
  uniques: number;
  /** requests - pageViews, labelled as a non-human/asset/crawler proxy, not exact. */
  nonPageviewRequests: number;
  topCountries: { country: string; requests: number }[];
  topStatus: { status: number; requests: number }[];
};

/** One Search Console query/page row. */
export type GscRow = {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};

export type GscSearchAnalytics = {
  siteUrl: string;
  startDate: string;
  endDate: string;
  dimension: string;
  rows: GscRow[];
  totals: { clicks: number; impressions: number; ctr: number; position: number };
};

/** A full daily snapshot written to automation/state/analytics-<date>.json. */
export type AnalyticsSnapshot = {
  date: string;
  generatedAt: string;
  windowDays: number;
  cloudflare: SourceResult<CloudflareTraffic>;
  searchConsoleQueries: SourceResult<GscSearchAnalytics>;
  searchConsolePages: SourceResult<GscSearchAnalytics>;
  /** Privacy-preserving aggregate chatbot/contributor events (deployed in a later PR). */
  engagement: SourceResult<Record<string, number>>;
  /** Names of the credentials that were missing this run (for the report + issue). */
  missingCredentials: string[];
};
