/**
 * Deterministic fallbacks that keep the daily pipeline publishing when a model
 * step flakes:
 *  - selectCandidates(): ranks discovered topics, then the curated evergreen
 *    backlog, skipping anything already published or not mapped to a category.
 *  - medlinePlusEvidence(): builds an evidence dossier from the MedlinePlus
 *    (U.S. National Library of Medicine) health-topics web service — free,
 *    keyless, and not blocked for bots — when the research agent writes nothing.
 * No model is involved, so none of this can loop or hallucinate sources.
 */
import { CATEGORIES } from "./policy";

export type Candidate = {
  title?: string;
  category?: string;
  medicalRisk?: string;
  primaryKeyword?: string;
};

export type EvidenceSource = {
  title: string;
  url: string;
  publisher: string;
  authoritative: boolean;
  accessedDate: string;
  retrievedFullText: boolean;
  claimsSupported: string[];
  evidenceLimitations: string;
};

export type Evidence = { topicSlug: string; sources: EvidenceSource[] };

/** Deterministic slug from a title: kebab-case, matching article.schema.json's pattern. */
export function toSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, 90)
    .replace(/-+$/, "");
}

/** LOW < MEDIUM/unknown < HIGH, so selection prefers lower-risk topics. */
export function riskRank(r?: string): number {
  const v = (r ?? "").toLowerCase();
  return v === "low" ? 0 : v === "high" ? 2 : 1;
}

/**
 * Ordered, de-duplicated topic pool: discovered topics first (lowest risk
 * first), then the evergreen backlog. Drops unmapped categories and slugs that
 * are already published.
 */
export function selectCandidates(
  discovered: Candidate[],
  backlog: Candidate[],
  published: Set<string>,
): Candidate[] {
  const usable = (c: Candidate) =>
    typeof c?.title === "string" && toSlug(c.title) !== "" && CATEGORIES.includes(c.category ?? "");
  const ranked = [
    ...discovered.filter(usable).sort((a, b) => riskRank(a.medicalRisk) - riskRank(b.medicalRisk)),
    ...backlog.filter(usable),
  ];
  const seen = new Set<string>();
  return ranked.filter((c) => {
    const slug = toSlug(c.title as string);
    if (published.has(slug) || seen.has(slug)) return false;
    seen.add(slug);
    return true;
  });
}

/** Minimal shape check the writer needs: >= 2 https sources with claims. */
export function validEvidence(ev: unknown): boolean {
  const sources = (ev as Evidence | null)?.sources;
  return (
    Array.isArray(sources) &&
    sources.filter(
      (s) =>
        typeof s?.url === "string" &&
        s.url.startsWith("https://") &&
        Array.isArray(s.claimsSupported) &&
        s.claimsSupported.length > 0,
    ).length >= 2
  );
}

const ENTITIES: Record<string, string> = {
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
};

function decode(s: string): string {
  return s.replace(/&(lt|gt|quot|#39|apos|nbsp);/g, (m) => ENTITIES[m] ?? m).replace(/&amp;/g, "&");
}

function stripTags(html: string): string {
  return html
    .replace(/<\/(p|li|h\d)>/gi, ". ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/(\.\s*){2,}/g, ". ")
    .trim();
}

type MedlineDoc = { title: string; url: string; summary: string };

/** Parse the MedlinePlus wsearch XML into plain-text documents. */
export function parseMedlinePlus(xml: string): MedlineDoc[] {
  const docs: MedlineDoc[] = [];
  for (const m of xml.matchAll(/<document\b[^>]*\burl="([^"]+)"[^>]*>([\s\S]*?)<\/document>/g)) {
    const field = (name: string) =>
      m[2].match(new RegExp(`<content name="${name}">([\\s\\S]*?)</content>`))?.[1] ?? "";
    const url = decode(m[1]);
    const title = stripTags(decode(field("title")));
    const summary = stripTags(decode(field("FullSummary")));
    if (url.startsWith("https://medlineplus.gov/") && title && summary)
      docs.push({ title, url, summary });
  }
  return docs;
}

const STOP = new Set(
  "a an and are as at be by can do for from health how in is it of on or the to vs what when why with your you".split(
    " ",
  ),
);
const words = (s: string) =>
  s
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !STOP.has(w));

/** Split a summary into up to `max` informative sentences (claims). */
export function claimsFrom(summary: string, max = 6): string[] {
  return summary
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 40 && s.length <= 400 && !s.endsWith("?"))
    .slice(0, max);
}

/**
 * Pick relevant MedlinePlus documents: a document qualifies when its title
 * shares a meaningful word with the topic (keyword/title/category), so an
 * off-topic page ranked first by the search engine is skipped.
 */
export function relevantDocs(docs: MedlineDoc[], topicText: string, max = 3): MedlineDoc[] {
  const terms = new Set(words(topicText).map((w) => w.replace(/s$/, "")));
  const out: MedlineDoc[] = [];
  for (const d of docs) {
    if (out.some((o) => o.url === d.url)) continue;
    if (!words(d.title).some((w) => terms.has(w.replace(/s$/, "")))) continue;
    if (claimsFrom(d.summary).length === 0) continue;
    out.push(d);
    if (out.length >= max) break;
  }
  return out;
}

async function searchMedlinePlus(term: string, fetchImpl: typeof fetch): Promise<MedlineDoc[]> {
  const url = `https://wsearch.nlm.nih.gov/ws/query?db=healthTopics&retmax=10&term=${encodeURIComponent(term)}`;
  try {
    const res = await fetchImpl(url, {
      headers: { "User-Agent": "HealthAnswerHub-content-pipeline/1.0" },
      signal: AbortSignal.timeout(30_000),
    });
    return res.ok ? parseMedlinePlus(await res.text()) : [];
  } catch {
    return [];
  }
}

/**
 * Deterministic evidence dossier from MedlinePlus. Returns null when fewer than
 * two relevant topic pages are found (the caller then tries another topic).
 */
export async function medlinePlusEvidence(
  slug: string,
  c: Candidate,
  category: string,
  fetchImpl: typeof fetch = fetch,
): Promise<Evidence | null> {
  const topicText = [c.primaryKeyword, c.title, category.replace(/-/g, " ")]
    .filter(Boolean)
    .join(" ");
  const queries = [c.primaryKeyword, c.title, category.replace(/-/g, " ")].filter(
    (q): q is string => typeof q === "string" && q.trim() !== "",
  );
  const found: MedlineDoc[] = [];
  for (const q of queries) {
    found.push(...(await searchMedlinePlus(q, fetchImpl)));
    if (relevantDocs(found, topicText).length >= 3) break;
  }
  const docs = relevantDocs(found, topicText);
  if (docs.length < 2) return null;
  const accessedDate = new Date().toISOString().slice(0, 10);
  return {
    topicSlug: slug,
    sources: docs.map((d) => ({
      title: d.title,
      url: d.url,
      publisher: "MedlinePlus (U.S. National Library of Medicine)",
      authoritative: true,
      accessedDate,
      retrievedFullText: true,
      claimsSupported: claimsFrom(d.summary),
      evidenceLimitations:
        "General consumer health summary from MedlinePlus; not a systematic review. Retrieved via the NLM web service.",
    })),
  };
}
