/**
 * Operative constants for the deterministic publication gates.
 *
 * This is the single source of truth for the numbers the gates enforce. The
 * human/agent-facing YAML (automation/config/publication-policy.yaml and
 * editorial-policy.yaml) mirrors these values; keep them in sync. Docker Agent
 * reads the YAML directly, the deterministic scripts read this module.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ORIGIN = "https://healthanswerhub.com";

/** Directory of this file (automation/scripts). */
export const SCRIPTS_DIR = dirname(fileURLToPath(import.meta.url));
/** automation/ root. */
export const AUTOMATION_DIR = dirname(SCRIPTS_DIR);
/** Repository root. */
export const REPO_ROOT = dirname(AUTOMATION_DIR);

export const PATHS = {
  drafts: join(REPO_ROOT, "content", "editorial-drafts.json"),
  blogDir: join(REPO_ROOT, "content", "blog"),
  imagesDir: join(REPO_ROOT, "public", "images"),
  allowlist: join(AUTOMATION_DIR, "config", "sources.allowlist.txt"),
  state: join(AUTOMATION_DIR, "state"),
  inventory: join(AUTOMATION_DIR, "state", "content-inventory.json"),
  samples: join(AUTOMATION_DIR, "samples"),
};

export const CATEGORIES = [
  "diabetes",
  "liver-health",
  "heart-health",
  "hypertension",
  "metabolic-health",
  "kidney-health",
  "thyroid-health",
  "respiratory-health",
  "womens-health",
  "pcos",
  "iron-deficiency-anaemia",
  "vitamin-d-deficiency",
  "vitamin-b12-deficiency",
  "nutrition",
  "mental-health",
];

export const LIMITS = {
  minWords: 1200,
  maxWords: 2600, // soft ceiling; policy target is 2000 but allow headroom
  maxArticlesPerRun: 3,
  maxRevisionAttempts: 2,
  minReferences: 2,
  fetchTimeoutMs: 30_000,
};

export const SEO = {
  seoTitleMax: 70,
  seoDescriptionMin: 40,
  seoDescriptionMax: 160,
};

export const DUPLICATE = {
  titleSimilarityThreshold: 0.6,
  slugTokenOverlapThreshold: 0.7,
};

/** Only LOW-risk content may publish autonomously. */
export const ALLOWED_PUBLISH_RISK = new Set(["LOW"]);

/** Read the authoritative-host allowlist (plain text, one host suffix per line). */
export function loadAllowlist(): string[] {
  if (!existsSync(PATHS.allowlist)) return [];
  return readFileSync(PATHS.allowlist, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
}

/** True if a URL's host is (a sub-domain of) an allowlisted authoritative host. */
export function isAuthoritativeUrl(url: string, allowlist = loadAllowlist()): boolean {
  let host: string;
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return false;
    host = u.hostname.toLowerCase();
  } catch {
    return false;
  }
  return allowlist.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
}

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 90);

/** Normalize text for similarity comparison (mirrors publication.normalizeSearch intent). */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replaceAll("hypertension", "high blood pressure")
    .replaceAll("blood glucose", "blood sugar")
    .replaceAll("nafld", "fatty liver")
    .replaceAll("masld", "fatty liver")
    .replaceAll("pcod", "pcos")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const STOPWORDS = new Set(
  "the a an and or of to for in on with how what why when is are your you can does do vs and/or about".split(
    /\s+/,
  ),
);

export function tokenSet(text: string): Set<string> {
  return new Set(
    normalize(text)
      .split(" ")
      .filter((t) => t.length > 2 && !STOPWORDS.has(t)),
  );
}

/** Jaccard similarity of two token sets (0..1). Free, no vector DB. */
export function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size && !b.size) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

export const today = () => new Date().toISOString().slice(0, 10);
