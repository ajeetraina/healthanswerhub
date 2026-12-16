/**
 * Google Search Console Search Analytics reader (read-only).
 *
 * Mints a short-lived access token from a service-account key (RS256 JWT →
 * oauth2 token exchange), then queries the Search Analytics API for query- and
 * page-level impressions, clicks, CTR and average position over a window.
 *
 * Credentials (read-only):
 *   GSC_SA_JSON     service-account key JSON (stringified). Scope requested:
 *                   https://www.googleapis.com/auth/webmasters.readonly
 *                   The service account email must be added as a user on the
 *                   Search Console property.
 *   GSC_SITE_URL    property, e.g. "https://healthanswerhub.com/" or
 *                   "sc-domain:healthanswerhub.com" (default: the https form)
 *
 * Missing/unauthorized → { available:false, reason } (never throws, never faked).
 */
import { createSign } from "node:crypto";
import type { GscRow, GscSearchAnalytics, SourceResult } from "./types";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
const DEFAULT_SITE = "https://healthanswerhub.com/";

type FetchFn = typeof fetch;
type ServiceAccount = { client_email: string; private_key: string };

const b64url = (buf: Buffer | string) =>
  Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

function dayStr(offsetDays: number, ref: Date): string {
  return new Date(ref.getTime() - offsetDays * 86_400_000).toISOString().slice(0, 10);
}

/** Build and RS256-sign a Google service-account assertion JWT. Exported for tests. */
export function signJwt(sa: ServiceAccount, now: Date): string {
  const iat = Math.floor(now.getTime() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: SCOPE,
      aud: TOKEN_URL,
      iat,
      exp: iat + 3600,
    }),
  );
  const signingInput = `${header}.${claim}`;
  const signature = b64url(createSign("RSA-SHA256").update(signingInput).sign(sa.private_key));
  return `${signingInput}.${signature}`;
}

function parseServiceAccount(raw: string): ServiceAccount | null {
  try {
    const sa = JSON.parse(raw) as Partial<ServiceAccount>;
    if (sa.client_email && sa.private_key) return sa as ServiceAccount;
  } catch {
    /* fall through */
  }
  return null;
}

async function getAccessToken(sa: ServiceAccount, now: Date, fetchFn: FetchFn): Promise<string> {
  const assertion = signJwt(sa, now);
  const res = await fetchFn(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }).toString(),
  });
  if (!res.ok) throw new Error(`token exchange HTTP ${res.status}`);
  const json = (await res.json()) as { access_token?: string };
  if (!json.access_token) throw new Error("token exchange returned no access_token");
  return json.access_token;
}

export async function fetchSearchAnalytics(opts: {
  dimension: "query" | "page";
  env?: NodeJS.ProcessEnv;
  windowDays?: number;
  rowLimit?: number;
  fetchFn?: FetchFn;
  now?: Date;
}): Promise<SourceResult<GscSearchAnalytics>> {
  const env = opts.env ?? process.env;
  const fetchFn = opts.fetchFn ?? fetch;
  const now = opts.now ?? new Date();
  const windowDays = opts.windowDays ?? 7;
  const rowLimit = opts.rowLimit ?? 25;

  const raw = env.GSC_SA_JSON?.trim();
  if (!raw) return { available: false, reason: "GSC_SA_JSON not set" };
  const sa = parseServiceAccount(raw);
  if (!sa)
    return {
      available: false,
      reason: "GSC_SA_JSON is not valid service-account JSON (need client_email + private_key)",
    };

  const siteUrl = env.GSC_SITE_URL?.trim() || DEFAULT_SITE;
  // Search Console data lags ~2-3 days; end the window 2 days ago to avoid an
  // empty/partial tail that would understate impressions.
  const endDate = dayStr(2, now);
  const startDate = dayStr(2 + windowDays, now);

  try {
    const token = await getAccessToken(sa, now, fetchFn);
    const url = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`;
    const res = await fetchFn(url, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ startDate, endDate, dimensions: [opts.dimension], rowLimit }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      return {
        available: false,
        reason: `GSC searchAnalytics HTTP ${res.status}${body ? `: ${body.slice(0, 160)}` : ""}`,
      };
    }
    const json = (await res.json()) as { rows?: GscRow[] };
    const rows = json.rows ?? [];
    const totals = rows.reduce(
      (t, r) => ({
        clicks: t.clicks + r.clicks,
        impressions: t.impressions + r.impressions,
        ctr: 0,
        position: t.position + r.position * r.impressions,
      }),
      { clicks: 0, impressions: 0, ctr: 0, position: 0 },
    );
    totals.ctr = totals.impressions ? totals.clicks / totals.impressions : 0;
    totals.position = totals.impressions ? totals.position / totals.impressions : 0;
    return {
      available: true,
      data: { siteUrl, startDate, endDate, dimension: opts.dimension, rows, totals },
      coverage: `GSC Search Analytics, ${opts.dimension} dimension, ${windowDays}-day window (${startDate}..${endDate}, 2-day lag), top ${rowLimit}`,
      sampledAt: now.toISOString(),
    };
  } catch (e) {
    return { available: false, reason: `GSC fetch failed: ${(e as Error).message}` };
  }
}
