/**
 * Deterministic weighted topic scoring (Growth Engine v2, issue #13).
 *
 *   total = 100 × (0.30·demand + 0.25·impressions + 0.20·gap + 0.15·evidence + 0.10·seasonality)
 *
 * Every component is 0..1 and derived ONLY from data the run actually has:
 *  - demand       — how many real trend/news signals (discover-trends.ts) share a
 *                   meaningful term with the topic. A count of matching signals,
 *                   never a search volume.
 *  - impressions  — Search Console impressions for queries sharing a term with
 *                   the topic (weighted toward page-2+ positions = opportunity).
 *                   0 when Search Console is unavailable, and the report says so.
 *  - gap          — how under-covered the topic's category is on the site.
 *  - evidence     — PubMed articles from the last 12 months for the keyword
 *                   (NCBI E-utilities). 0 when the count could not be fetched.
 *  - seasonality  — a fixed month→category table (northern-hemisphere / India
 *                   calendar: winter respiratory + vitamin D, festive-season
 *                   diabetes/heart, monsoon/summer hydration, etc.).
 *
 * Hard exclusion: a near-duplicate of a published article (check-duplicates.ts
 * Jaccard gate). Per the 2026-12-20 owner decision this only ORDERS / FILTERS
 * candidates — it adds no blocking publish gate.
 *
 * The scorer is pure; fetchEvidenceCounts() is the only network step and fails soft.
 */
import type { AnalyticsSnapshot } from "../analytics/types";
import type { Inventory } from "./audit-content";
import { checkDuplicate } from "./check-duplicates";
import type { TrendSignal } from "./discover-trends";
import { CATEGORIES, tokenSet } from "./policy";
import { toSlug, type Candidate } from "./topic-fallback";

export const WEIGHTS = {
  demand: 0.3,
  impressions: 0.25,
  gap: 0.2,
  evidence: 0.15,
  seasonality: 0.1,
} as const;

export type ComponentScores = { [K in keyof typeof WEIGHTS]: number };

export type ScoredTopic = {
  candidate: Candidate;
  slug: string;
  total: number;
  components: ComponentScores;
  notes: string[];
};

export type ScoreResult = {
  ranked: ScoredTopic[];
  excluded: { title: string; reason: string }[];
  /** Run-level caveats (e.g. "Search Console unavailable — impressions scored 0"). */
  caveats: string[];
};

export type ScoreContext = {
  signals: TrendSignal[];
  inventory: Inventory;
  analytics?: AnalyticsSnapshot | null;
  /** slug → PubMed article count over the last 12 months (missing = unknown). */
  evidenceCounts?: Record<string, number>;
  /** 1–12. */
  month: number;
};

/** Month (1–12) → categories with seasonal relevance that month. */
export const SEASONAL: Record<number, string[]> = {
  1: ["metabolic-health", "nutrition", "respiratory-health", "vitamin-d-deficiency"],
  2: ["heart-health", "respiratory-health", "vitamin-d-deficiency"],
  3: ["womens-health", "kidney-health", "respiratory-health"],
  4: ["kidney-health", "nutrition"],
  5: ["kidney-health", "hypertension", "nutrition"],
  6: ["kidney-health", "liver-health", "nutrition"],
  7: ["liver-health", "iron-deficiency-anaemia", "respiratory-health"],
  8: ["liver-health", "iron-deficiency-anaemia", "nutrition"],
  9: ["heart-health", "pcos", "womens-health"],
  10: ["mental-health", "womens-health", "thyroid-health"],
  11: ["diabetes", "respiratory-health", "heart-health"],
  12: ["respiratory-health", "vitamin-d-deficiency", "diabetes", "heart-health", "mental-health"],
};

const round = (n: number, d = 3) => Math.round(n * 10 ** d) / 10 ** d;

/** Words too generic to signal topical demand on their own. */
const GENERIC = new Set(
  (
    "health healthy disease diseases condition symptoms signs causes treatment treatments management " +
    "manage prevention prevent care daily habits tips guide explained understanding risk risks factors " +
    "adults people new study research help support techniques know everyone ways body life"
  ).split(" "),
);

/** Demand/impression terms: the primary keyword when present, else the title, minus generic words. */
export function topicTokens(c: Candidate): Set<string> {
  const base = tokenSet(c.primaryKeyword?.trim() ? c.primaryKeyword : (c.title ?? ""));
  const specific = new Set([...base].filter((t) => !GENERIC.has(t)));
  return specific.size ? specific : tokenSet(c.title ?? "");
}

function overlaps(a: Set<string>, text: string): boolean {
  for (const t of tokenSet(text)) if (a.has(t)) return true;
  return false;
}

/** Score and rank candidates. Pure: same inputs → same output. */
export function scoreTopics(candidates: Candidate[], ctx: ScoreContext): ScoreResult {
  const caveats: string[] = [];
  const gsc = ctx.analytics?.searchConsoleQueries;
  const gscRows = gsc?.available ? gsc.data.rows : null;
  if (!gscRows)
    caveats.push(
      `Search Console unavailable${gsc && !gsc.available ? ` (${gsc.reason})` : ""} — impressions component scored 0 for every topic`,
    );
  if (!ctx.signals.length) caveats.push("no trend signals — demand component scored 0");
  if (!ctx.evidenceCounts || !Object.keys(ctx.evidenceCounts).length)
    caveats.push("PubMed evidence counts unavailable — evidence component scored 0");

  const counts = CATEGORIES.map((c) => ctx.inventory.categories[c] ?? 0);
  const maxCount = Math.max(1, ...counts);
  const seasonal = new Set(SEASONAL[ctx.month] ?? []);

  const ranked: ScoredTopic[] = [];
  const excluded: ScoreResult["excluded"] = [];

  candidates.forEach((c) => {
    const title = c.title ?? "";
    const slug = toSlug(title);
    const dup = checkDuplicate(
      { title, slug, tags: c.primaryKeyword ? [c.primaryKeyword] : [] },
      ctx.inventory,
    );
    if (dup.isDuplicate) {
      excluded.push({
        title,
        reason: `near-duplicate of published "${dup.bestMatch?.slug}" (title similarity ${round(dup.bestMatch?.titleSimilarity ?? 0, 2)}) — update it instead`,
      });
      return;
    }

    const terms = topicTokens(c);
    const notes: string[] = [];

    const matching = ctx.signals.filter((s) => overlaps(terms, s.title));
    const demand = Math.min(1, matching.length / 3);
    if (matching.length)
      notes.push(
        `${matching.length} matching signal(s): ${[...new Set(matching.map((s) => s.feed))].join(", ")}`,
      );

    let impressions = 0;
    if (gscRows) {
      const opp = gscRows
        .filter((r) => overlaps(terms, r.keys.join(" ")))
        .reduce((sum, r) => sum + r.impressions * (r.position > 10 ? 1 : 0.5), 0);
      impressions = Math.min(1, Math.log10(1 + opp) / 4);
      if (opp) notes.push(`${Math.round(opp)} weighted Search Console impressions`);
    }

    const catCount = ctx.inventory.categories[c.category ?? ""] ?? 0;
    const gap = 1 - catCount / maxCount;
    notes.push(`${catCount} published in ${c.category}`);

    const pubmed = ctx.evidenceCounts?.[slug];
    const evidence = pubmed === undefined ? 0 : Math.min(1, Math.log10(1 + pubmed) / 5);
    if (pubmed !== undefined) notes.push(`${pubmed} PubMed articles (12 mo)`);

    const seasonality = seasonal.has(c.category ?? "") ? 1 : 0;

    const components: ComponentScores = {
      demand: round(demand),
      impressions: round(impressions),
      gap: round(gap),
      evidence: round(evidence),
      seasonality,
    };
    const total = round(
      100 *
        (Object.keys(WEIGHTS) as (keyof ComponentScores)[]).reduce(
          (s, k) => s + WEIGHTS[k] * components[k],
          0,
        ),
      1,
    );
    ranked.push({ candidate: c, slug, total, components, notes });
  });

  // Stable: ties keep the incoming order (discovered before backlog).
  ranked.sort((a, b) => b.total - a.total);
  return { ranked, excluded, caveats };
}

/**
 * PubMed article counts (last 365 days) per candidate keyword via NCBI
 * E-utilities esearch — free and keyless. Sequential with a delay to stay under
 * NCBI's 3 requests/second limit. Failures are simply omitted (scored 0).
 */
export async function fetchEvidenceCounts(
  candidates: Candidate[],
  fetchImpl: typeof fetch = fetch,
  delayMs = 400,
): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const c of candidates) {
    const term = (c.primaryKeyword || c.title || "").trim();
    const slug = toSlug(c.title ?? "");
    if (!term || !slug || slug in out) continue;
    const url =
      "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&rettype=count" +
      `&retmode=json&datetype=pdat&reldate=365&tool=healthanswerhub&term=${encodeURIComponent(term)}`;
    try {
      const res = await fetchImpl(url, { signal: AbortSignal.timeout(15_000) });
      if (res.ok) {
        const n = Number(
          ((await res.json()) as { esearchresult?: { count?: string } }).esearchresult?.count,
        );
        if (Number.isFinite(n)) out[slug] = n;
      }
    } catch {
      /* fail soft: unknown evidence count scores 0 */
    }
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
  }
  return out;
}
