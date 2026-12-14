/**
 * WHO announcement summaries shown on /global-health/who.
 *
 * Records live in content/who-updates.json and are written only by the
 * deterministic monitor (automation/scripts/who-monitor.ts) after every
 * validation gate passes. scripts/generate-discovery.ts copies the publishable
 * ones into src/generated/who-updates.json, which is the only file the browser
 * bundle imports.
 */
export type WhoKeyPoint = {
  /** Reader-friendly point, written in plain English. */
  text: string;
  /** Sentence copied word for word from the WHO page that supports the point. */
  evidence: string;
};

export type WhoUpdate = {
  id: string;
  title: string;
  url: string;
  /** Date WHO published the item (YYYY-MM-DD). */
  sourcePublishedDate: string;
  /** Date HealthAnswerHub checked the summary against the WHO page (YYYY-MM-DD). */
  checkedDate: string;
  type: "news";
  topic: string;
  summary: string;
  keyPoints: WhoKeyPoint[];
  status: "published" | "withdrawn";
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isWhoUrl(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && (u.hostname === "who.int" || u.hostname.endsWith(".who.int"));
  } catch {
    return false;
  }
}

export const wordCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

/** Structural gate. Content checks against the WHO page happen in the monitor. */
export function isPublishableWhoUpdate(u: WhoUpdate) {
  return Boolean(
    u.status === "published" &&
    u.id &&
    u.title.trim() &&
    isWhoUrl(u.url) &&
    DATE.test(u.sourcePublishedDate) &&
    DATE.test(u.checkedDate) &&
    u.topic.trim() &&
    wordCount(u.summary) >= 40 &&
    wordCount(u.summary) <= 200 &&
    u.keyPoints.length >= 2 &&
    u.keyPoints.length <= 5 &&
    u.keyPoints.every((k) => k.text.trim() && k.evidence.trim()),
  );
}

export function sortWhoUpdates(updates: WhoUpdate[]) {
  return [...updates].sort((a, b) =>
    (b.sourcePublishedDate + b.checkedDate).localeCompare(a.sourcePublishedDate + a.checkedDate),
  );
}
