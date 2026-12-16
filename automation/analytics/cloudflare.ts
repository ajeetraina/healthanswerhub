/**
 * Cloudflare GraphQL Analytics reader (read-only).
 *
 * Uses the official Analytics GraphQL API (httpRequests1dGroups) to report, for
 * a trailing window: total requests, human-ish page views, unique visitors, the
 * requests-minus-pageViews gap (a crawler/asset/automation proxy — NOT an exact
 * bot count), top countries and top response statuses.
 *
 * Credentials (all read-only):
 *   CF_ANALYTICS_API_TOKEN   Account/zone Analytics:Read token
 *   CLOUDFLARE_ZONE_ID       zone tag (optional; auto-discovered via /zones if absent)
 *   CF_SITE                  zone name for discovery (default healthanswerhub.com)
 *
 * Missing/unauthorized → { available:false, reason } (never throws, never faked).
 */
import type { CloudflareTraffic, SourceResult } from "./types";

const GRAPHQL = "https://api.cloudflare.com/client/v4/graphql";
const ZONES = "https://api.cloudflare.com/client/v4/zones";
const DEFAULT_SITE = "healthanswerhub.com";

type FetchFn = typeof fetch;

/** YYYY-MM-DD for `n` days before `ref` (ref defaults to now). */
function dayStr(offsetDays: number, ref = new Date()): string {
  const d = new Date(ref.getTime() - offsetDays * 86_400_000);
  return d.toISOString().slice(0, 10);
}

async function discoverZoneId(
  token: string,
  site: string,
  fetchFn: FetchFn,
): Promise<string | null> {
  try {
    const res = await fetchFn(`${ZONES}?name=${encodeURIComponent(site)}&status=active`, {
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: { id: string }[] };
    return json.result?.[0]?.id ?? null;
  } catch {
    return null;
  }
}

const QUERY = `
query Traffic($zoneTag: String!, $since: String!, $until: String!) {
  viewer {
    zones(filter: { zoneTag: $zoneTag }) {
      httpRequests1dGroups(
        limit: 31
        filter: { date_geq: $since, date_lt: $until }
        orderBy: [date_ASC]
      ) {
        sum {
          requests
          pageViews
          countryMap { clientCountryName requests }
          responseStatusMap { edgeResponseStatus requests }
        }
        uniq { uniques }
      }
    }
  }
}`;

/** Aggregate per-day groups into one window total. */
function aggregate(
  groups: {
    sum: {
      requests: number;
      pageViews: number;
      countryMap: { clientCountryName: string; requests: number }[];
      responseStatusMap: { edgeResponseStatus: number; requests: number }[];
    };
    uniq: { uniques: number };
  }[],
  since: string,
  until: string,
): CloudflareTraffic {
  let requests = 0;
  let pageViews = 0;
  let uniques = 0;
  const countries = new Map<string, number>();
  const statuses = new Map<number, number>();
  for (const g of groups) {
    requests += g.sum.requests ?? 0;
    pageViews += g.sum.pageViews ?? 0;
    uniques += g.uniq?.uniques ?? 0;
    for (const c of g.sum.countryMap ?? [])
      countries.set(c.clientCountryName, (countries.get(c.clientCountryName) ?? 0) + c.requests);
    for (const s of g.sum.responseStatusMap ?? [])
      statuses.set(s.edgeResponseStatus, (statuses.get(s.edgeResponseStatus) ?? 0) + s.requests);
  }
  const top = <K>(m: Map<K, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  return {
    since,
    until,
    requests,
    pageViews,
    uniques,
    nonPageviewRequests: Math.max(0, requests - pageViews),
    topCountries: top(countries).map(([country, requests]) => ({ country, requests })),
    topStatus: top(statuses).map(([status, requests]) => ({ status, requests })),
  };
}

export async function fetchCloudflareTraffic(opts: {
  env?: NodeJS.ProcessEnv;
  windowDays?: number;
  fetchFn?: FetchFn;
  now?: Date;
}): Promise<SourceResult<CloudflareTraffic>> {
  const env = opts.env ?? process.env;
  const fetchFn = opts.fetchFn ?? fetch;
  const windowDays = opts.windowDays ?? 7;
  const now = opts.now ?? new Date();

  const token = env.CF_ANALYTICS_API_TOKEN?.trim();
  if (!token) return { available: false, reason: "CF_ANALYTICS_API_TOKEN not set" };

  const site = env.CF_SITE?.trim() || DEFAULT_SITE;
  const zoneTag = env.CLOUDFLARE_ZONE_ID?.trim() || (await discoverZoneId(token, site, fetchFn));
  if (!zoneTag)
    return {
      available: false,
      reason: `could not resolve zone id (set CLOUDFLARE_ZONE_ID; token needs Zone:Read or Analytics:Read for ${site})`,
    };

  const since = dayStr(windowDays, now);
  const until = dayStr(0, now);
  try {
    const res = await fetchFn(GRAPHQL, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ query: QUERY, variables: { zoneTag, since, until } }),
    });
    if (!res.ok) return { available: false, reason: `Cloudflare GraphQL HTTP ${res.status}` };
    const json = (await res.json()) as {
      errors?: { message: string }[];
      data?: { viewer?: { zones?: { httpRequests1dGroups: Parameters<typeof aggregate>[0] }[] } };
    };
    if (json.errors?.length)
      return { available: false, reason: `Cloudflare GraphQL error: ${json.errors[0].message}` };
    const groups = json.data?.viewer?.zones?.[0]?.httpRequests1dGroups ?? [];
    return {
      available: true,
      data: aggregate(groups, since, until),
      coverage: `zone ${site} httpRequests1dGroups, ${windowDays}-day window (${since}..${until}), 1-day granularity; pageViews≈human, requests include bots/assets`,
      sampledAt: now.toISOString(),
    };
  } catch (e) {
    return { available: false, reason: `Cloudflare fetch failed: ${(e as Error).message}` };
  }
}
