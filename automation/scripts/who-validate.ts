/**
 * Deterministic checks for WHO announcement summaries. Pure functions, no
 * network: the monitor (who-monitor.ts) and the unit tests both use them.
 *
 * A summary is publishable only when every gate here passes AND the separate
 * model verification pass marks every statement as supported (fail-closed).
 */
import { isWhoUrl, wordCount, type WhoKeyPoint } from "../../src/lib/who-updates";

export type Gate = { id: string; passed: boolean; detail?: string };

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  rsquo: "'",
  lsquo: "'",
  rdquo: '"',
  ldquo: '"',
  ndash: "-",
  mdash: "-",
  hellip: "...",
};

export function decodeEntities(s: string) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}

/** Turn a WHO page into plain text. Prefers the <article> or <main> region. */
export function htmlToText(html: string) {
  let h = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|nav|header|footer|form|iframe)\b[\s\S]*?<\/\1>/gi, " ");
  const region =
    h.match(/<article\b[\s\S]*<\/article>/i)?.[0] ?? h.match(/<main\b[\s\S]*<\/main>/i)?.[0];
  if (region && region.length > 500) h = region;
  return decodeEntities(
    h
      .replace(/<(br|\/p|\/li|\/h\d|\/div|\/tr)\b[^>]*>/gi, "\n")
      // Inline tags (links, emphasis) sit inside sentences: drop them without adding spaces.
      .replace(/<\/?(a|span|strong|em|b|i|u|sup|sub|abbr|small|mark|time)\b[^>]*>/gi, "")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
}

/** Normalise text for word-for-word comparison (case, quotes, dashes, spaces). */
export function normalize(s: string) {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’‛′`]/g, "'")
    .replace(/[“”‟″]/g, '"')
    .replace(/[‐-―−]/g, "-")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?)\]%])/g, "$1")
    .replace(/([([])\s+/g, "$1")
    .trim();
}

/**
 * Numbers as written, e.g. "1,700" -> "1700", "5%" -> "5". WHO often writes
 * thousands with spaces ("634 000"), so those groups are joined first.
 */
export function numbersIn(s: string) {
  const joined = s.normalize("NFKC").replace(/(\d)[ \u00a0\u2009\u202f](?=\d{3}\b)/g, "$1");
  return (joined.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) =>
    n.replace(/,/g, "").replace(/\.$/, ""),
  );
}

/** House style: no em or en dashes in prose. */
export function sanitizeProse(s: string) {
  return s
    .replace(/\s*[—]\s*/g, ", ")
    .replace(/(\d)\s*–\s*(\d)/g, "$1 to $2")
    .replace(/\s*–\s*/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}

export function splitSentences(s: string) {
  return s
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/)
    .map((x) => x.trim())
    .filter(Boolean);
}

const FORBIDDEN: [RegExp, string][] = [
  [/healthanswerhub/i, "mentions HealthAnswerHub"],
  [/\bendors/i, "talks about endorsement"],
  [/\b(dose|dosage|dosing)\b/i, "gives dosing information"],
  [/\b\d[\d,]*(\.\d+)?\s?(mg|mcg|µg|ml)\b/i, "gives a medicine amount"],
  [/\byou (should|must) (take|stop|start)\b/i, "gives personal medical instructions"],
  [/\b(cure[sd]?|miracle|guaranteed)\b/i, "uses overclaiming language"],
  [/\b(as an ai|language model)\b/i, "contains model chatter"],
];

export type DraftSummary = {
  relevant: boolean;
  topic: string;
  summary: string;
  keyPoints: WhoKeyPoint[];
};

/**
 * Every deterministic gate. `source` is the plain text of the WHO page.
 * Returns all gate results so the report shows exactly what failed.
 */
export function checkSummary(draft: DraftSummary, source: string, url: string): Gate[] {
  const src = normalize(source);
  const srcNumbers = new Set(numbersIn(source));
  const gates: Gate[] = [];
  const add = (id: string, passed: boolean, detail?: string) =>
    gates.push({ id, passed, ...(passed ? {} : { detail }) });

  add("source_is_who", isWhoUrl(url), url);
  add("source_has_content", wordCount(source) >= 120, `${wordCount(source)} words`);
  add("relevant_to_readers", draft.relevant === true, "model marked item as not relevant");
  add("topic_present", Boolean(draft.topic?.trim()) && wordCount(draft.topic) <= 4, draft.topic);

  const sw = wordCount(draft.summary ?? "");
  add("summary_length", sw >= 40 && sw <= 160, `${sw} words (need 40 to 160)`);

  const kp = Array.isArray(draft.keyPoints) ? draft.keyPoints : [];
  add("key_point_count", kp.length >= 2 && kp.length <= 5, `${kp.length} key points`);

  kp.forEach((k, i) => {
    const ev = normalize(k.evidence ?? "");
    add(`kp${i}_text`, Boolean(k.text?.trim()) && wordCount(k.text) <= 40, k.text);
    add(
      `kp${i}_evidence_verbatim`,
      wordCount(ev) >= 6 && src.includes(ev),
      `evidence not found word for word on the WHO page: "${k.evidence}"`,
    );
    const evNums = new Set(numbersIn(k.evidence ?? ""));
    const missing = numbersIn(k.text ?? "").filter((n) => !evNums.has(n));
    add(
      `kp${i}_numbers_match_evidence`,
      missing.length === 0,
      `numbers not in the supporting sentence: ${missing.join(", ")}`,
    );
  });

  const summaryMissing = numbersIn(draft.summary ?? "").filter((n) => !srcNumbers.has(n));
  add(
    "summary_numbers_on_page",
    summaryMissing.length === 0,
    `numbers not on the WHO page: ${summaryMissing.join(", ")}`,
  );

  const prose = [draft.summary ?? "", ...kp.map((k) => k.text ?? "")].join("\n");
  for (const [re, why] of FORBIDDEN) {
    // Allowed only when the WHO page itself uses the same wording.
    const hit = prose.match(re)?.[0];
    const onPage = hit ? src.replace(/,/g, "").includes(normalize(hit).replace(/,/g, "")) : false;
    add(`no_${why.replace(/\W+/g, "_")}`, !hit || onPage, `${why}: "${hit}"`);
  }
  return gates;
}

export const allPassed = (gates: Gate[]) => gates.every((g) => g.passed);
