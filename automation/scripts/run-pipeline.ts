/**
 * Top-level orchestration glue for the daily pipeline. This is the deterministic
 * trusted driver the GitHub Actions workflow calls. It does NOT itself write
 * medical content — the Docker Agent team writes candidate article packages and
 * independent validator verdicts to disk, and this driver runs them through the
 * mandatory gates and the trusted publisher.
 *
 * Contract between agents and this driver (keeps stdout-parsing out of the loop):
 *   automation/state/packages/<slug>.json   -> ArticlePackage (article.schema.json)
 *   automation/state/verdicts/<slug>.json    -> ValidatorVerdict[] (validation.schema.json)
 *
 * Modes:
 *   --offline        use automation/samples/ fixtures; do NOT invoke a model
 *                    (used by tests and for a model-free deterministic dry run)
 *   (default)        invoke the Docker Agent editorial team headless, then gate
 *   --live           actually publish (otherwise every publish is a DRY RUN)
 *   --source <dir>   read packages from <dir> instead of state/packages
 *   --no-net         skip network reachability checks (offline source verify)
 *
 * Fail-closed: if the model/Model Runner is unavailable in agent mode, the run
 * aborts and publishes nothing.
 */
import { spawnSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { buildInventory } from "./audit-content";
import { collectAnalytics, writeSnapshot } from "../analytics/collect";
import { publishArticle } from "./publish-article";
import {
  articlePackageSchema,
  validateArticle,
  type ArticlePackage,
  type Verdict,
} from "./validate-article";
import { faqItems } from "../../src/lib/faq";
import { writeReport, type RunState } from "./generate-report";
import {
  agentTimeoutMs,
  AUTOMATION_DIR,
  CATEGORIES,
  estimateRunCostUsd,
  LIMITS,
  maxRunUsd,
  PATHS,
  REPO_ROOT,
  resolveModel,
  today,
} from "./policy";

const AGENT_FILE = join(AUTOMATION_DIR, "agents", "editorial-team.yaml");
const PACKAGES_DIR = join(PATHS.state, "packages");
const VERDICTS_DIR = join(PATHS.state, "verdicts");
const EVIDENCE_DIR = join(PATHS.state, "evidence");
const CANDIDATES_FILE = join(PATHS.state, "candidate-topics.json");
const DOCKER_AGENT_VERSION = "v1.157.2";
// The active model/provider is resolved from the environment. The real model id
// the agent team uses is pinned in editorial-team.yaml; resolveModel() mirrors
// it so the report label can never drift from what actually ran. Override the
// OpenAI model id with OPENAI_MODEL. Primary = OpenAI API (gpt-4o-mini by
// default); free NVIDIA cloud API and a local dmr model are alternates.
const ACTIVE_MODEL = resolveModel();
const MODEL = ACTIVE_MODEL.label;

function dockerAgentVersion(): string {
  const r = spawnSync("docker", ["agent", "version"], { encoding: "utf8" });
  return r.status === 0 ? (r.stdout.split("\n")[0] || DOCKER_AGENT_VERSION).trim() : "unavailable";
}

/**
 * Fail-closed precondition. Primary provider is the OpenAI API: require the
 * `docker agent` CLI and a non-empty OPENAI_API_KEY. If that is absent we accept
 * a NVIDIA cloud key, then finally a reachable local Docker Model Runner (dmr).
 */
function preflight(): { ok: boolean; detail: string } {
  const cli = spawnSync("docker", ["agent", "version"], { encoding: "utf8" });
  if (cli.status !== 0) return { ok: false, detail: "`docker agent` CLI not available" };

  // Budget guard: refuse to invoke a billed model if the worst-case estimated
  // spend for this run exceeds the configured ceiling (OPENAI_MAX_USD). This
  // caps a mis-set OPENAI_MODEL or a raised article cap before any token burns.
  const est = estimateRunCostUsd(ACTIVE_MODEL.provider, ACTIVE_MODEL.modelId);
  const cap = maxRunUsd();
  if (est > cap) {
    return {
      ok: false,
      detail:
        `estimated worst-case run cost $${est.toFixed(2)} exceeds OPENAI_MAX_USD ceiling ` +
        `$${cap.toFixed(2)} (model ${ACTIVE_MODEL.modelId}). Raise OPENAI_MAX_USD or use a cheaper model.`,
    };
  }

  if (process.env.OPENAI_API_KEY) {
    return { ok: true, detail: `OpenAI API key present (est. ≤ $${est.toFixed(2)}/run)` };
  }
  if (process.env.NVIDIA_API_KEY) {
    return { ok: true, detail: "NVIDIA cloud API key present (free tier)" };
  }

  // No cloud key → expect the optional local Model Runner fallback.
  const doctor = spawnSync("docker", ["agent", "doctor"], { encoding: "utf8" });
  const out = `${doctor.stdout}${doctor.stderr}`;
  if (!/reachable/i.test(out) || /no such file|not running|unable to/i.test(out))
    return {
      ok: false,
      detail:
        "No OPENAI_API_KEY or NVIDIA_API_KEY set and local Docker Model Runner not " +
        "reachable. Set OPENAI_API_KEY, or a free NVIDIA_API_KEY, or start Model Runner.",
    };
  return { ok: true, detail: out.split("\n").find((l) => /reachable/i.test(l)) ?? "ok" };
}

/** Remove any package/verdict artifacts left over from a previous run so a live
 * run can only ever act on content this run's agents actually produced. */
function purgeStaleArtifacts(): void {
  for (const dir of [PACKAGES_DIR, VERDICTS_DIR]) {
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
      rmSync(join(dir, f), { force: true });
    }
  }
}

/** A single candidate topic from trend_discovery (topic.schema.json subset we read). */
type Candidate = { title?: string; category?: string; medicalRisk?: string; primaryKeyword?: string };

/** Safe JSON read: returns null if the file is missing or unparseable. */
function readJsonFile<T>(path: string): T | null {
  try {
    return existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as T) : null;
  } catch {
    return null;
  }
}

/** Deterministic slug from a title: kebab-case, matching article.schema.json's pattern. */
function toSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, 90)
    .replace(/-+$/, "");
}

/** LOW < MEDIUM/unknown < HIGH, so selection prefers lower-risk topics. */
function riskRank(r?: string): number {
  const v = (r ?? "").toLowerCase();
  return v === "low" ? 0 : v === "high" ? 2 : 1;
}

/**
 * Read the package the writer produced and force its slug to the canonical one.
 * The driver owns the slug (the article.schema.json pattern forbids spaces, which
 * the model has gotten wrong), so we never trust the model's slug field. Returns
 * the normalized object, or null if there is no parseable file to normalize.
 */
function normalizePackage(path: string, slug: string): Record<string, unknown> | null {
  const pkg = readJsonFile<Record<string, unknown>>(path);
  if (!pkg || typeof pkg !== "object") return null;
  pkg.slug = slug;
  try {
    writeFileSync(path, JSON.stringify(pkg, null, 2));
  } catch {
    return null;
  }
  return pkg;
}

/** Zod issues for a package as a short "path: message; ..." string, or "" if valid. */
function schemaIssues(pkg: unknown): string {
  const parsed = articlePackageSchema.safeParse(pkg);
  return parsed.success ? "" : parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
}

/**
 * Content-quality issues the Zod schema can't express but the publish gates
 * enforce (word count, known category, required sections, FAQ). Mirrors the
 * checks in validate-article so the writer gets the same feedback the gate will
 * apply, and self-corrects before we reach the gate. "" means content is OK.
 */
function contentIssues(pkg: Record<string, unknown>): string {
  const body = typeof pkg.body === "string" ? pkg.body : "";
  const problems: string[] = [];
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  if (words < LIMITS.minWords) problems.push(`body has ${words} words (need >= ${LIMITS.minWords})`);
  if (!CATEGORIES.includes(pkg.category as string))
    problems.push(`category "${pkg.category}" must be one of ${CATEGORIES.join(", ")}`);
  if (!/^##\s+when to see a doctor/im.test(body))
    problems.push('missing a "## When to see a doctor" section');
  const faqs = faqItems(body);
  if (!(faqs.length >= 1 && faqs.every((f) => f.answer.length > 0)))
    problems.push('missing a parseable "## Frequently asked questions" section (### question + answer)');
  const firstPara = body.split(/\n\s*\n/).find((p) => p.trim() && !p.trim().startsWith("#")) ?? "";
  if (firstPara.trim().length < 80)
    problems.push("opening must be a plain-text direct-answer paragraph of >= 80 chars (not a heading)");
  return problems.join("; ");
}

/**
 * Bounded invocation of ONE named agent from the team file. We invoke each agent
 * directly (`--agent <name>`) instead of the root orchestrator, because the
 * model-driven orchestrator reliably falls into degenerate transfer_task/think
 * loops. The driver owns the slug, the file paths and the ordering.
 *
 * Success is judged by the OUTPUT FILE on disk, never the exit code: Docker
 * Agent's loop-detector can exit non-zero AFTER an agent has already written its
 * file, and a deterministic re-check must not discard that work. stdout/stderr
 * stream straight to the CI log so a real failure is still visible.
 *
 * Safety mode: `restricted` auto-approves "safe" calls (read/write files) and
 * DENIES the rest — which includes `fetch`, since the headless classifier can't
 * ask a human. Agents that must reach the network (research/validation against
 * live authoritative sources) therefore run `autonomous`. That is safe here
 * because capability is gated by the agent's toolsets + the permissions list,
 * not the safety mode: no agent has a shell toolset, `fetch` is restricted to
 * the authoritative allow-listed domains by the toolset, writes are confined to
 * automation/state/**, and the deny-list blocks content/src/public/shell/git.
 */
function runAgent(
  agentName: string,
  prompt: string,
  timeoutMs: number,
  safety: "restricted" | "autonomous" = "restricted",
): void {
  spawnSync(
    "docker",
    ["agent", "run", AGENT_FILE, "--agent", agentName, "--exec", "--safety", safety, prompt],
    {
      cwd: REPO_ROOT,
      timeout: timeoutMs,
      stdio: ["ignore", "inherit", "inherit"],
      env: { ...process.env, TELEMETRY_ENABLED: "false" },
    },
  );
}

/**
 * Deterministic editorial driver. Sequences single-purpose agents and verifies
 * each step's output file before advancing. Writes packages+verdicts to disk for
 * the gates + trusted publisher; invokes NO root orchestrator.
 */
function runEditorialTeam(): { ok: boolean; detail: string } {
  // Fresh per-run state: clear last run's artifacts before the agents write, so
  // a stale topic/evidence/package can never leak into this run.
  purgeStaleArtifacts();
  for (const d of [EVIDENCE_DIR, PACKAGES_DIR, VERDICTS_DIR]) mkdirSync(d, { recursive: true });
  rmSync(CANDIDATES_FILE, { force: true });
  for (const f of readdirSync(EVIDENCE_DIR).filter((f) => f.endsWith(".json")))
    rmSync(join(EVIDENCE_DIR, f), { force: true });

  // Per-step cap keeps a single hung/looping agent bounded; the global deadline
  // keeps the whole sequence inside the Actions job cap even in the worst case.
  const stepMs = Math.min(agentTimeoutMs(), 10 * 60 * 1000);
  const deadline = Date.now() + 45 * 60 * 1000;
  const overBudget = () => Date.now() > deadline;

  // 1) Discovery — one agent writes the candidate list; judged by the file. We
  //    force EVERGREEN, category-mapped, LOW-risk education topics because the
  //    safety gate (correctly) blocks news stories about individuals as HIGH risk.
  runAgent(
    "trend_discovery",
    "Read automation/state/trend-signals.json for inspiration, then produce at least 8 candidate topics as a " +
      "JSON array (automation/schemas/topic.schema.json) and WRITE it to automation/state/candidate-topics.json.\n" +
      "STRICT rules:\n" +
      "- EVERGREEN, patient-facing HEALTH EDUCATION topics (e.g. \"How to lower high blood pressure naturally\"), " +
      "NOT news headlines and NOT stories about a specific person, event or organisation. Turn a trending signal " +
      "into the general educational question behind it.\n" +
      `- Each topic's "category" MUST be EXACTLY one of: ${CATEGORIES.join(", ")}. Map it to the best fit.\n` +
      '- Set "medicalRisk" to "low": general, non-personalised education only — no individual diagnosis/treatment.\n' +
      "- Include title, primaryKeyword, searchIntent, trendEvidence (real source URLs with dates) and " +
      "opportunityScore. Never fabricate statistics. Ignore sports/entertainment/politics/place-name trends.",
    stepMs,
  );
  const candidates = readJsonFile<Candidate[]>(CANDIDATES_FILE);
  if (!Array.isArray(candidates) || candidates.length === 0)
    return { ok: false, detail: "trend_discovery produced no candidate-topics.json" };

  // 2) Deterministic selection + dedup — no model, so no loop. Require a topic
  //    that maps to a real site category and is NOT HIGH risk (the two things the
  //    gates reject), prefer the lowest risk, and skip titles already published.
  //    The similarity gate re-checks duplication independently downstream.
  const existing = new Set(buildInventory().items.map((i) => i.slug));
  const chosen = [...candidates]
    .filter((c) => c.title && toSlug(c.title))
    .filter((c) => CATEGORIES.includes((c.category ?? "") as string))
    .filter((c) => riskRank(c.medicalRisk) < 2) // exclude HIGH-risk topics up front
    .sort((a, b) => riskRank(a.medicalRisk) - riskRank(b.medicalRisk))
    .find((c) => !existing.has(toSlug(c.title as string)));
  if (!chosen)
    return {
      ok: false,
      detail: "no fresh candidate with a valid site category and low/medium risk was produced",
    };
  const slug = toSlug(chosen.title as string);
  const category = chosen.category as string;
  const topic =
    `slug: ${slug}. Topic title: "${chosen.title}". Category: ${category}. This is GENERAL, ` +
    `non-personalized patient education — keep it LOW risk (no individual diagnosis, dosing or treatment advice).`;

  // 3) Research -> evidence/<slug>.json. Retry once: some authoritative hosts
  //    block bots (robots.txt 403) or 404 a page, so steer the agent to skip a
  //    blocked source and fall back to bot-friendly ones rather than giving up.
  const evPath = join(EVIDENCE_DIR, `${slug}.json`);
  for (let attempt = 1; attempt <= 2 && !readJsonFile(evPath) && !overBudget(); attempt++) {
    runAgent(
      "medical_research",
      `${topic} Research it using ONLY authoritative sources and WRITE the evidence dossier to ` +
        `automation/state/evidence/${slug}.json (schema automation/schemas/evidence.schema.json, >= 2 ` +
        `independent sources). Fetch and READ the ACTUAL source pages; do not rely on memory. If a source is ` +
        `blocked or errors (robots.txt/403/404/timeout), SKIP it and use a DIFFERENT allowed authoritative ` +
        `source — prefer medlineplus.gov, www.who.int, www.cdc.gov, www.nih.gov, www.nhs.uk, which allow ` +
        `fetching. Use exactly this slug for the filename; never a title-based name.`,
      stepMs,
      "autonomous", // needs network fetch to authoritative sources
    );
    if (!readJsonFile(evPath)) console.error(`[driver] medical_research attempt ${attempt}/2 wrote no evidence`);
  }
  if (!readJsonFile(evPath))
    return { ok: false, detail: `medical_research wrote no evidence/${slug}.json (sources unreachable?)` };

  // 4) Write -> packages/<slug>.json. The driver owns the slug and validates the
  //    package against the schema itself, feeding the precise Zod errors back for
  //    one targeted retry so the writer can self-correct.
  const pkgPath = join(PACKAGES_DIR, `${slug}.json`);
  let issues = "unwritten";
  for (let attempt = 1; attempt <= 3 && issues && !overBudget(); attempt++) {
    const fixup =
      attempt === 1
        ? ""
        : ` Your previous attempt FAILED these checks — fix EVERY one, and if the body was too short SUBSTANTIALLY ` +
          `EXPAND each section with more full paragraphs until it clears the word minimum: ${issues}.`;
    runAgent(
      "content_writer",
      `${topic} Read the evidence at automation/state/evidence/${slug}.json and WRITE the COMPLETE article JSON ` +
        `package to automation/state/packages/${slug}.json. It MUST pass every publication gate:\n` +
        `- "slug": exactly "${slug}"\n` +
        `- "category": EXACTLY one of ${CATEGORIES.join(", ")} (pick the best fit)\n` +
        `- "title": 10-120 chars; "description": 40-300 chars; "tags": array of 3-10 short strings\n` +
        `- "body": CLEAN Markdown prose (no HTML, no <!DOCTYPE>, no angle-bracket tags) totalling AT LEAST ` +
        `${LIMITS.minWords} words — aim for 1500-1800. Hit EVERY one of these per-section word minimums so the ` +
        `total clears ${LIMITS.minWords} (write full multi-sentence paragraphs, not bullet fragments): opening ` +
        `direct-answer paragraph, plain text and NOT a heading (>=100 words); "## What it is and why it matters" ` +
        `(>=250 words); "## Causes and risk factors" (>=250 words); "## Prevention and self-care" (>=250 words); ` +
        `"## Management and treatment" (>=250 words); "## When to see a doctor" (>=120 words); and ` +
        `"## Frequently asked questions" with at least 3 "### <question>" subheadings, each answered in >=80 words.\n` +
        `- "references": array of at least ${LIMITS.minReferences} objects, each EXACTLY ` +
        `{"title": "...", "url": "https://...", "date": "YYYY-MM-DD"}\n` +
        `- "claimToSource": array of at least 1 object, each EXACTLY {"claim": "...", "sourceUrl": "https://..."}; ` +
        `every sourceUrl MUST be one of the "references" URLs verbatim\n` +
        `- "seoTitle": 10-70 chars; "seoDescription": 40-160 chars; "featuredImageAlt": at least 10 chars\n` +
        `Use only https URLs that appear in the evidence dossier.${fixup} Never use a title-based filename.`,
      stepMs,
    );
    const norm = normalizePackage(pkgPath, slug);
    issues = norm
      ? [schemaIssues(norm), contentIssues(norm)].filter(Boolean).join("; ")
      : "no package file was written";
    if (issues) console.error(`[driver] packages/${slug}.json invalid (attempt ${attempt}/3): ${issues}`);
  }
  if (issues) return { ok: false, detail: `content_writer package invalid: ${issues}` };

  // 5) SEO polish in place — non-fatal. Snapshot the valid package first and
  //    revert if SEO corrupts the schema, so a valid package always survives.
  if (!overBudget()) {
    const good = readFileSync(pkgPath, "utf8");
    runAgent(
      "seo_geo",
      `${topic} Edit automation/state/packages/${slug}.json IN PLACE to improve seoTitle, seoDescription, tags ` +
        `and headings. Keep it valid JSON and keep "slug" equal to ${slug}.`,
      stepMs,
    );
    const after = normalizePackage(pkgPath, slug);
    if (!after || schemaIssues(after)) {
      writeFileSync(pkgPath, good);
      console.error(`[driver] seo_geo produced an invalid package; reverted to the pre-SEO version`);
    }
  }

  // 6) Independent validators -> verdicts/<slug>.json (each appends). Non-fatal:
  //    the deterministic gates make the real publish/quarantine decision, and a
  //    missing verdict simply means the article will be quarantined, not published.
  const validators: Array<{ name: string; safety: "restricted" | "autonomous" }> = [
    { name: "medical_validator", safety: "autonomous" }, // re-checks claims against live sources
    { name: "safety_validator", safety: "restricted" },
    { name: "quality_validator", safety: "restricted" },
  ];
  for (const v of validators) {
    if (overBudget()) break;
    runAgent(
      v.name,
      `${topic} Read the article at automation/state/packages/${slug}.json and APPEND your verdict (with slug ` +
        `${slug}) to the JSON ARRAY at automation/state/verdicts/${slug}.json, creating the array if it does not ` +
        `exist. Match automation/schemas/validation.schema.json; never overwrite another validator's verdict. ` +
        `Set verdict:"pass" when your checks clear; this is general, non-personalized educational content, so set ` +
        `riskLevel:"LOW" unless it truly gives individual diagnosis/dosing or other higher-risk advice. Use ` +
        `"revise" for fixable issues, "quarantine" only if it genuinely needs clinical review, "reject" only if unsafe.`,
      stepMs,
      v.safety,
    );
  }

  const verdicts = readJsonFile<unknown[]>(join(VERDICTS_DIR, `${slug}.json`));
  const n = Array.isArray(verdicts) ? verdicts.length : 0;
  return { ok: true, detail: `wrote packages/${slug}.json with ${n}/3 validator verdicts` };
}

function loadPackages(
  dir: string,
  opts: { minMtimeMs?: number; rejected?: string[] } = {},
): { slug: string; pkg: ArticlePackage; verdicts: Verdict[] }[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .filter((f) => {
      // Stale-artifact guard: in live mode reject any package older than this
      // run's start, so a leftover package from a previous run can never be
      // published. Skew tolerance of 5s absorbs clock jitter.
      if (opts.minMtimeMs === undefined) return true;
      const mtime = statSync(join(dir, f)).mtimeMs;
      if (mtime >= opts.minMtimeMs - 5_000) return true;
      opts.rejected?.push(`${f} (stale: written before this run started)`);
      return false;
    })
    .map((f) => {
      const pkg = JSON.parse(readFileSync(join(dir, f), "utf8")) as ArticlePackage;
      const slug = pkg.slug ?? f.replace(/\.json$/, "");
      const vPath = join(VERDICTS_DIR, `${slug}.json`);
      const vSample = join(PATHS.samples, "verdicts", `${slug}.json`);
      const verdicts: Verdict[] = existsSync(vPath)
        ? JSON.parse(readFileSync(vPath, "utf8"))
        : existsSync(vSample)
          ? JSON.parse(readFileSync(vSample, "utf8"))
          : [];
      return { slug, pkg, verdicts };
    });
}

async function main() {
  const live = process.argv.includes("--live");
  const offline = process.argv.includes("--offline");
  const net = !process.argv.includes("--no-net");
  const srcIdx = process.argv.indexOf("--source");
  const startedAt = new Date().toISOString();

  // Fail-closed: fixtures must never reach a live publish. --offline uses the
  // sample packages and skips the model; combining it with --live would publish
  // non-agent-generated fixture content, so refuse the combination outright.
  if (offline && live) {
    console.error(
      "FAIL-CLOSED: --offline and --live are mutually exclusive. --offline uses " +
        "fixtures and must never publish. Publishing nothing.",
    );
    process.exit(1);
  }

  const estimatedCostUsd = offline
    ? 0
    : estimateRunCostUsd(ACTIVE_MODEL.provider, ACTIVE_MODEL.modelId);

  const state: RunState = {
    date: today(),
    startedAt,
    finishedAt: startedAt,
    dockerAgentVersion: dockerAgentVersion(),
    model: offline ? "offline-fixture" : MODEL,
    estimatedCostUsd,
    dryRun: !live,
    candidateTopics: [],
    selectedTopics: [],
    rejectedTopics: [],
    articles: [],
    quarantined: [],
    errors: [],
    warnings: [],
  };

  // Content inventory is always built (read-only) so dedup has a baseline.
  const inv = buildInventory();
  state.warnings.push(`content inventory: ${inv.publishedCount} published articles`);

  // Read-only analytics snapshot (skipped offline to keep that job hermetic).
  // Never fatal: missing credentials degrade to an explicit gap in the report.
  if (!offline) {
    try {
      const snapshot = await collectAnalytics({ windowDays: 7 });
      state.analytics = snapshot;
      writeSnapshot(snapshot);
      if (snapshot.missingCredentials.length)
        state.warnings.push(
          `analytics missing credentials: ${snapshot.missingCredentials.join(", ")}`,
        );
    } catch (e) {
      state.warnings.push(`analytics capture failed (non-fatal): ${(e as Error).message}`);
    }
  }

  let packagesDir = srcIdx !== -1 ? process.argv[srcIdx + 1] : PACKAGES_DIR;

  if (offline) {
    packagesDir = srcIdx !== -1 ? process.argv[srcIdx + 1] : join(PATHS.samples, "packages");
    state.warnings.push("OFFLINE mode: using fixtures, model not invoked");
  } else {
    const pre = preflight();
    if (!pre.ok) {
      state.errors.push(`FAIL-CLOSED: ${pre.detail}. Publishing nothing.`);
      state.finishedAt = new Date().toISOString();
      const { markdown } = writeReport(state);
      console.log(markdown);
      process.exit(1);
    }
    const team = runEditorialTeam();
    if (!team.ok) state.errors.push(`editorial team: ${team.detail}`);
  }

  // In live mode, reject any package written before this run began (stale guard).
  const staleRejected: string[] = [];
  const packages = loadPackages(packagesDir, {
    minMtimeMs: live && !offline ? Date.parse(startedAt) : undefined,
    rejected: staleRejected,
  }).slice(0, LIMITS.maxArticlesPerRun);
  for (const r of staleRejected) state.warnings.push(`rejected stale package: ${r}`);
  if (!packages.length) {
    state.warnings.push(
      "no candidate packages produced — publishing nothing (quality over volume)",
    );
  }

  for (const { slug, pkg, verdicts } of packages) {
    state.candidateTopics.push({ title: pkg.title ?? slug, category: pkg.category ?? "unknown" });
    try {
      const report = await validateArticle(pkg, verdicts, { net });
      const failedGates = report.gates.filter((g) => !g.passed).map((g) => g.name);
      if (report.decision === "quarantine") state.quarantined.push(slug);
      const result = await publishArticle(pkg, verdicts, { live, net });
      state.articles.push({
        slug,
        decision: report.decision,
        riskLevel: report.riskLevel,
        published: result.published,
        url: result.url,
        failedGates,
      });
      if (result.published || report.decision === "publish") state.selectedTopics.push(slug);
      else
        state.rejectedTopics.push({
          title: pkg.title ?? slug,
          reason: `${report.decision}: ${failedGates.join(", ") || result.reason}`,
        });
    } catch (e) {
      state.errors.push(`${slug}: ${(e as Error).message}`);
      state.rejectedTopics.push({ title: pkg.title ?? slug, reason: (e as Error).message });
    }
  }

  state.finishedAt = new Date().toISOString();
  const { markdown, jsonPath } = writeReport(state);
  console.log(markdown);
  console.error(`\n✓ report → ${jsonPath}`);

  // Emit GitHub Actions summary when running in CI.
  if (process.env.GITHUB_STEP_SUMMARY) {
    try {
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown + "\n");
    } catch {
      /* non-fatal */
    }
  }
  process.exit(state.errors.length && !state.articles.some((a) => a.published) && live ? 1 : 0);
}

if (import.meta.main) await main();
