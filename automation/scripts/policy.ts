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

/**
 * Resolve the active model/provider from the environment. The real model id the
 * Docker Agent team uses is pinned in automation/agents/editorial-team.yaml; this
 * mirrors it for the deterministic driver's labels, cost estimate and reports so
 * there is a single truthful source (the report label must not drift from the
 * configured model). Override the OpenAI model id with OPENAI_MODEL.
 */
export function resolveModel(env: NodeJS.ProcessEnv = process.env): {
  provider: "openai" | "nvidia" | "local";
  modelId: string;
  label: string;
} {
  if (env.OPENAI_API_KEY) {
    const modelId = env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
    return { provider: "openai", modelId, label: `openai/${modelId} (OpenAI API)` };
  }
  if (env.NVIDIA_API_KEY) {
    const modelId = env.NVIDIA_MODEL?.trim() || "nvidia/nemotron (build.nvidia.com)";
    return { provider: "nvidia", modelId, label: `${modelId} (NVIDIA free API)` };
  }
  return {
    provider: "local",
    modelId: "ai/qwen3:latest",
    label: "dmr/ai/qwen3:latest (local fallback)",
  };
}

/**
 * Approx USD per 1M tokens (input, output) for billed models. Used ONLY for a
 * conservative worst-case pre-run budget estimate. NVIDIA's free tier and local
 * Model Runner are not billed per token and estimate to $0. Keep this current;
 * an unknown OpenAI model falls back to a deliberately high estimate so the
 * budget guard errs toward caution rather than silently under-counting.
 */
export const MODEL_PRICING_USD_PER_MTOK: Record<string, { in: number; out: number }> = {
  "gpt-4o-mini": { in: 0.15, out: 0.6 },
  "gpt-4o": { in: 2.5, out: 10 },
  "gpt-4.1-mini": { in: 0.4, out: 1.6 },
  "gpt-4.1": { in: 2.0, out: 8.0 },
};

/** Per-call token assumptions for the cost estimate (mirror editorial-team.yaml max_tokens). */
export const COST_ASSUMPTIONS = {
  maxOutputTokens: 8000,
  assumedInputTokens: 16000,
  callsPerArticle: 10, // orchestrator + ~9 sub-agents/validators
};

/**
 * Worst-case estimated USD cost of a single run. Assumes every article in the
 * run (maxArticlesPerRun) uses the full input+output token budget across all
 * agent/validator passes. Deliberately an over-estimate. Returns 0 for the
 * NVIDIA free tier and local models (not billed per token).
 */
export function estimateRunCostUsd(provider: string, modelId: string): number {
  if (provider !== "openai") return 0;
  const price = MODEL_PRICING_USD_PER_MTOK[modelId] ?? { in: 2.5, out: 10 };
  const perCall =
    (COST_ASSUMPTIONS.assumedInputTokens * price.in +
      COST_ASSUMPTIONS.maxOutputTokens * price.out) /
    1_000_000;
  return +(perCall * COST_ASSUMPTIONS.callsPerArticle * LIMITS.maxArticlesPerRun).toFixed(4);
}

/**
 * Configurable hard ceiling (USD) for a single run's ESTIMATED model spend. The
 * driver refuses to invoke the model if the worst-case estimate exceeds this,
 * so a mis-set OPENAI_MODEL or a raised article cap can never cause an unbounded
 * bill. Default keeps a daily run comfortably bounded; set OPENAI_MAX_USD to
 * override.
 */
export function maxRunUsd(env: NodeJS.ProcessEnv = process.env): number {
  const v = Number(env.OPENAI_MAX_USD);
  return Number.isFinite(v) && v > 0 ? v : 0.5;
}

/** Bounded agent run timeout (ms). Keeps a hung Docker Agent from burning a full runner. */
export function agentTimeoutMs(env: NodeJS.ProcessEnv = process.env): number {
  const v = Number(env.AGENT_TIMEOUT_MS);
  return Number.isFinite(v) && v > 0 ? v : 25 * 60 * 1000;
}

/** Number of attempts for a transient (spawn-level) agent failure. */
export function agentMaxAttempts(env: NodeJS.ProcessEnv = process.env): number {
  const v = Number(env.AGENT_MAX_ATTEMPTS);
  return Number.isFinite(v) && v >= 1 ? Math.floor(v) : 2;
}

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
