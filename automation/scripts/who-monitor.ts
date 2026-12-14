/**
 * Daily WHO announcement monitor for /global-health/who.
 *
 *   bun automation/scripts/who-monitor.ts            # live: writes content/who-updates.json
 *   bun automation/scripts/who-monitor.ts --dry-run  # fetch + summarise + check, write nothing
 *   flags: --limit 3  --days 10
 *
 * Flow per new WHO news item:
 *   1. fetch the WHO page and turn it into plain text
 *   2. a model drafts a plain-English summary + key points, each key point with a
 *      sentence copied word for word from the page
 *   3. deterministic gates (who-validate.ts): evidence must appear verbatim on the
 *      page, numbers must match, no dosing/endorsement/overclaiming, length limits
 *   4. a second, separate model call checks every statement against the page
 *   5. only if ALL gates pass is the record appended as "published"
 *
 * Fail-closed: no API key, a fetch error, bad model JSON or any failed gate means
 * the item is skipped (and logged in automation/state/who-monitor-report.json).
 * Skipped items are retried on the next run while they are still recent.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { isPublishableWhoUpdate, isWhoUrl, type WhoUpdate } from "../../src/lib/who-updates";
import {
  allPassed,
  checkSummary,
  decodeEntities,
  htmlToText,
  sanitizeProse,
  splitSentences,
  type DraftSummary,
  type Gate,
} from "./who-validate";

/** WHO newsroom data feed (current). The RSS feed lags behind, so it is only a fallback. */
export const NEWS_API_URL =
  "https://www.who.int/api/news/newsitems?sf_culture=en&$orderby=PublicationDateAndTime%20desc&$top=30";
export const FEED_URL = "https://www.who.int/rss-feeds/news-english.xml";
const UPDATES = "content/who-updates.json";
const REPORT_DIR = "automation/state";
const MAX_SOURCE_CHARS = 14000;

export type FeedItem = { title: string; url: string; date: string; description: string };

export function parseRss(xml: string): FeedItem[] {
  const items: FeedItem[] = [];
  for (const m of xml.matchAll(/<item\b[\s\S]*?<\/item>/gi)) {
    const block = m[0];
    const tag = (name: string) => {
      const raw =
        block.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, "i"))?.[1] ?? "";
      return decodeEntities(raw.replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, "$1"))
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    };
    const url = tag("link") || tag("guid");
    const d = new Date(tag("pubDate"));
    if (!url || Number.isNaN(d.getTime())) continue;
    items.push({
      title: tag("title"),
      url: url.replace(/^http:\/\//, "https://"),
      date: d.toISOString().slice(0, 10),
      description: tag("description"),
    });
  }
  return items;
}

type NewsApiItem = {
  Title?: string;
  ItemDefaultUrl?: string;
  UrlName?: string;
  PublicationDateAndTime?: string;
};

/** Parse WHO's newsroom OData response ({ value: [...] }) into feed items. */
export function parseNewsApi(json: string): FeedItem[] {
  const data = JSON.parse(json) as { value?: NewsApiItem[] };
  const items: FeedItem[] = [];
  for (const n of data.value ?? []) {
    const path = n.ItemDefaultUrl || (n.UrlName ? `/${n.UrlName}` : "");
    const d = new Date(n.PublicationDateAndTime ?? "");
    if (!n.Title || !path || Number.isNaN(d.getTime())) continue;
    items.push({
      title: decodeEntities(n.Title).trim(),
      url: `https://www.who.int/news/item${path.startsWith("/") ? "" : "/"}${path}`,
      date: d.toISOString().slice(0, 10),
      description: "",
    });
  }
  return items;
}

/** Newsroom API first; RSS only if the API fails or returns nothing. */
export async function loadFeed(fetcher: (url: string) => Promise<string>) {
  try {
    const items = parseNewsApi(await fetcher(NEWS_API_URL));
    if (items.length) return { source: "WHO newsroom API", items };
  } catch (e) {
    console.log(`WHO newsroom API unavailable (${(e as Error).message}); using RSS.`);
  }
  return { source: "WHO RSS", items: parseRss(await fetcher(FEED_URL)) };
}

export function idFromUrl(url: string) {
  const last = new URL(url).pathname.split("/").filter(Boolean).pop() ?? url;
  return last
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 90);
}

// ---------------------------------------------------------------------------
// Model access (OpenAI-compatible). OPENAI_API_KEY first, NVIDIA as alternate.
// ---------------------------------------------------------------------------
export type ModelCall = (system: string, user: string) => Promise<string>;

export function modelFromEnv(env = process.env): { call: ModelCall; label: string } | null {
  const provider = env.OPENAI_API_KEY
    ? {
        base: "https://api.openai.com/v1",
        key: env.OPENAI_API_KEY,
        model: env.WHO_MONITOR_MODEL || "gpt-4o-mini",
        json: true,
      }
    : env.NVIDIA_API_KEY
      ? {
          base: "https://integrate.api.nvidia.com/v1",
          key: env.NVIDIA_API_KEY,
          model: env.WHO_MONITOR_MODEL || "meta/llama-3.3-70b-instruct",
          json: false,
        }
      : null;
  if (!provider) return null;
  const call: ModelCall = async (system, user) => {
    const res = await fetch(`${provider.base}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${provider.key}` },
      body: JSON.stringify({
        model: provider.model,
        temperature: 0,
        max_tokens: 1500,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        ...(provider.json ? { response_format: { type: "json_object" } } : {}),
      }),
    });
    if (!res.ok) throw new Error(`model HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return data.choices?.[0]?.message?.content ?? "";
  };
  return { call, label: `${provider.model} (${new URL(provider.base).hostname})` };
}

export function parseJsonObject<T>(text: string): T {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("model did not return JSON");
  return JSON.parse(text.slice(start, end + 1)) as T;
}

const SUMMARY_SYSTEM = `You summarise World Health Organization (WHO) announcements for HealthAnswerHub, an independent health education website for the general public.
Rules:
- Use ONLY facts stated in the SOURCE text. Never add outside knowledge, opinions or predictions.
- Plain, simple English. Short sentences. No em dashes. No hype words.
- Do not give personal medical advice, diagnoses, medicine names with doses, or treatment instructions.
- Do not mention HealthAnswerHub and do not suggest WHO endorses anyone.
- Keep any numbers exactly as written in the SOURCE.
- Keep who did what exactly as the SOURCE says (for example "governments in high-income countries spent", not "high-income countries spent").
- Each key point must say only what its own evidence sentence says.
- Evidence must be ONE complete sentence copied character for character from the SOURCE. Do not shorten, merge or fix it.
- Mark relevant=false if the item is mainly internal WHO business (staff appointments, procurement, meeting logistics, vacancies) or has no health information useful to the public.
Return ONLY a JSON object:
{"relevant": boolean,
 "topic": "1 to 3 word topic, e.g. Nutrition, Outbreaks, Vaccines, Mental health, Health policy",
 "summary": "60 to 120 words, written for the public, saying what WHO announced and why it matters",
 "keyPoints": [{"text": "one plain-English point, max 30 words", "evidence": "one full sentence copied EXACTLY, word for word, from the SOURCE that supports this point"}]}
Give 3 or 4 key points.`;

const VERIFY_SYSTEM = `You are a strict fact checker. For each numbered STATEMENT, decide if the SOURCE text directly states it. Use no outside knowledge. A statement is supported only if every fact, number, name and claim in it is stated in the SOURCE. Paraphrase is fine; added detail, stronger wording, a changed meaning, or a changed subject (who did, said or spent something) is NOT supported.
Return ONLY a JSON object: {"results": [{"index": 0, "supported": true, "reason": "short reason"}]} with one entry per statement.`;

export type ItemOutcome = {
  id: string;
  title: string;
  url: string;
  decision: "published" | "skipped" | "error";
  reason?: string;
  gates?: Gate[];
  unsupported?: string[];
};

export type Deps = {
  fetchText: (url: string) => Promise<string>;
  model: ModelCall;
  today: string;
};

/** Models sometimes wrap a copied sentence in an extra pair of quote marks. */
export function stripWrappingQuotes(s: string) {
  const t = s.trim();
  const inner = t.slice(1, -1);
  const wrapped = /^["“'].*["”']$/.test(t) && !/["“”]/.test(inner);
  return wrapped ? inner.trim() : t;
}

export async function processItem(
  item: FeedItem,
  deps: Deps,
): Promise<{ outcome: ItemOutcome; record?: WhoUpdate }> {
  const id = idFromUrl(item.url);
  const base = { id, title: item.title, url: item.url };
  if (!isWhoUrl(item.url))
    return { outcome: { ...base, decision: "skipped", reason: "not a who.int URL" } };

  const source = htmlToText(await deps.fetchText(item.url)).slice(0, MAX_SOURCE_CHARS);
  const sourceBlock = `TITLE: ${item.title}\nDATE: ${item.date}\nSOURCE:\n${source}`;

  const raw = parseJsonObject<DraftSummary>(await deps.model(SUMMARY_SYSTEM, sourceBlock));
  const draft: DraftSummary = {
    relevant: raw.relevant === true,
    topic: sanitizeProse(String(raw.topic ?? "")),
    summary: sanitizeProse(String(raw.summary ?? "")),
    keyPoints: (Array.isArray(raw.keyPoints) ? raw.keyPoints : []).map((k) => ({
      text: sanitizeProse(String(k?.text ?? "")),
      evidence: stripWrappingQuotes(String(k?.evidence ?? "")),
    })),
  };

  const gates = checkSummary(draft, `${item.title}\n${source}`, item.url);
  if (!allPassed(gates))
    return {
      outcome: {
        ...base,
        decision: "skipped",
        reason: draft.relevant ? "failed deterministic checks" : "not relevant to readers",
        gates,
      },
    };

  // Independent verification pass: every sentence and key point vs the page.
  const statements = [...splitSentences(draft.summary), ...draft.keyPoints.map((k) => k.text)];
  const verdict = parseJsonObject<{ results?: { index: number; supported: boolean }[] }>(
    await deps.model(
      VERIFY_SYSTEM,
      `SOURCE:\n${source}\n\nSTATEMENTS:\n${statements.map((s, i) => `${i}. ${s}`).join("\n")}`,
    ),
  );
  const results = Array.isArray(verdict.results) ? verdict.results : [];
  const unsupported = statements.filter(
    (_, i) => results.find((r) => Number(r.index) === i)?.supported !== true,
  );
  if (unsupported.length)
    return {
      outcome: {
        ...base,
        decision: "skipped",
        reason: "verification pass failed",
        gates,
        unsupported,
      },
    };

  const record: WhoUpdate = {
    id,
    title: item.title,
    url: item.url,
    sourcePublishedDate: item.date,
    checkedDate: deps.today,
    type: "news",
    topic: draft.topic,
    summary: draft.summary,
    keyPoints: draft.keyPoints,
    status: "published",
  };
  if (!isPublishableWhoUpdate(record))
    return { outcome: { ...base, decision: "skipped", reason: "failed structural gate", gates } };
  return { outcome: { ...base, decision: "published", gates }, record };
}

function flag(name: string, fallback: number) {
  const i = process.argv.indexOf(`--${name}`);
  const v = i >= 0 ? Number(process.argv[i + 1]) : NaN;
  return Number.isFinite(v) && v > 0 ? v : fallback;
}

async function fetchText(url: string) {
  const res = await fetch(url, {
    headers: {
      "user-agent": "HealthAnswerHub-WHO-monitor/1.0 (+https://healthanswerhub.com)",
      accept: "application/json, text/html, application/xml;q=0.9, */*;q=0.8",
    },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  if (!isWhoUrl(res.url || url)) throw new Error(`redirected away from who.int: ${res.url}`);
  return res.text();
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const limit = flag("limit", 3);
  const days = flag("days", 10);
  const today = new Date().toISOString().slice(0, 10);
  const model = modelFromEnv();
  if (!model) {
    console.error("::error::No OPENAI_API_KEY or NVIDIA_API_KEY set. Nothing published.");
    process.exit(1);
  }

  const existing: WhoUpdate[] = existsSync(UPDATES)
    ? JSON.parse(readFileSync(UPDATES, "utf8"))
    : [];
  const known = new Set(existing.map((u) => u.id));
  const cutoff = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);

  const { source: feedSource, items: feed } = await loadFeed(fetchText);
  const fresh = feed
    .filter((i) => i.date >= cutoff && !known.has(idFromUrl(i.url)))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
  const newest =
    feed
      .map((i) => i.date)
      .sort()
      .at(-1) ?? "none";
  console.log(
    `${feedSource}: ${feed.length} items (newest ${newest}), ${fresh.length} new to check (limit ${limit}, since ${cutoff}). Model: ${model.label}`,
  );

  const outcomes: ItemOutcome[] = [];
  const added: WhoUpdate[] = [];
  for (const item of fresh) {
    try {
      const { outcome, record } = await processItem(item, { fetchText, model: model.call, today });
      outcomes.push(outcome);
      if (record) added.push(record);
      console.log(
        `- ${outcome.decision.toUpperCase()}: ${item.title}${outcome.reason ? ` (${outcome.reason})` : ""}`,
      );
      for (const g of outcome.gates?.filter((x) => !x.passed) ?? [])
        console.log(`    failed ${g.id}: ${(g.detail ?? "").slice(0, 200)}`);
      for (const u of outcome.unsupported ?? []) console.log(`    unsupported: ${u.slice(0, 200)}`);
    } catch (e) {
      outcomes.push({
        id: idFromUrl(item.url),
        title: item.title,
        url: item.url,
        decision: "error",
        reason: (e as Error).message,
      });
      console.log(`- ERROR: ${item.title} (${(e as Error).message})`);
    }
  }

  mkdirSync(REPORT_DIR, { recursive: true });
  writeFileSync(
    `${REPORT_DIR}/who-monitor-report.json`,
    JSON.stringify({ date: today, dryRun, model: model.label, outcomes }, null, 2) + "\n",
  );
  const summary = [
    `## WHO monitor (${today})${dryRun ? " (dry run)" : ""}`,
    "",
    ...outcomes.map(
      (o) => `- **${o.decision}**: [${o.title}](${o.url})${o.reason ? `: ${o.reason}` : ""}`,
    ),
    outcomes.length ? "" : "No new WHO announcements to check.",
  ].join("\n");
  if (process.env.GITHUB_STEP_SUMMARY)
    writeFileSync(process.env.GITHUB_STEP_SUMMARY, summary + "\n", { flag: "a" });

  if (!dryRun && added.length) {
    writeFileSync(UPDATES, JSON.stringify([...added, ...existing], null, 2) + "\n");
    console.log(`Added ${added.length} WHO update(s) to ${UPDATES}.`);
  } else console.log(dryRun ? "Dry run: nothing written." : "No updates passed every check.");
}

if (import.meta.main) await main();
