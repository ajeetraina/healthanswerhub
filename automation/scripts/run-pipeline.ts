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
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { buildInventory } from "./audit-content";
import { publishArticle } from "./publish-article";
import { validateArticle, type ArticlePackage, type Verdict } from "./validate-article";
import { writeReport, type RunState } from "./generate-report";
import { AUTOMATION_DIR, LIMITS, PATHS, REPO_ROOT, today } from "./policy";

const AGENT_FILE = join(AUTOMATION_DIR, "agents", "editorial-team.yaml");
const PACKAGES_DIR = join(PATHS.state, "packages");
const VERDICTS_DIR = join(PATHS.state, "verdicts");
const DOCKER_AGENT_VERSION = "v1.157.2";
// Primary provider is the OpenAI API (gpt-5.1-mini); the free NVIDIA cloud API
// and a local dmr model remain as alternates. Label only — the real model id
// lives in editorial-team.yaml.
const MODEL = process.env.OPENAI_API_KEY
  ? "openai/gpt-5.1-mini (OpenAI API)"
  : process.env.NVIDIA_API_KEY
    ? "nvidia (build.nvidia.com, free API)"
    : "dmr/ai/qwen3:latest (local fallback)";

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

  if (process.env.OPENAI_API_KEY) {
    return { ok: true, detail: "OpenAI API key present" };
  }
  if (process.env.NVIDIA_API_KEY) {
    return { ok: true, detail: "NVIDIA cloud API key present" };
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

/** Invoke the Docker Agent editorial team headless. Agents write packages+verdicts to disk. */
function runEditorialTeam(): { ok: boolean; detail: string } {
  mkdirSync(PACKAGES_DIR, { recursive: true });
  mkdirSync(VERDICTS_DIR, { recursive: true });
  const prompt =
    "Execute the daily health content workflow. Discover >=10 candidate topics from the free trend " +
    "sources, audit existing published content for overlap, shortlist up to 3 non-duplicate LOW-risk " +
    "topics, research each against authoritative sources, write and SEO-optimize the articles, run the " +
    "independent medical-evidence, safety and quality validators, and WRITE each finished article package " +
    `to ${PACKAGES_DIR}/<slug>.json and its validator verdicts to ${VERDICTS_DIR}/<slug>.json. ` +
    "Publish nothing yourself; the deterministic publisher handles that. If no topic qualifies, write no files.";
  // No --json: we read results from files on disk (packages/verdicts), not from
  // stdout, and the JSON transcript is huge. maxBuffer is raised well above the
  // 1 MB default so a long transcript can't trigger ENOBUFS and kill the agent.
  const res = spawnSync(
    "docker",
    ["agent", "run", "--exec", "--safety", "restricted", AGENT_FILE, prompt],
    {
      cwd: REPO_ROOT,
      encoding: "utf8",
      timeout: 55 * 60 * 1000,
      maxBuffer: 256 * 1024 * 1024,
      env: { ...process.env, TELEMETRY_ENABLED: "false" },
    },
  );
  // Surface the Docker Agent transcript so CI logs show what the model actually
  // did (and any NVIDIA/model error). Previously this was swallowed.
  const stdout = res.stdout ?? "";
  const stderr = res.stderr ?? "";
  if (stdout.trim()) console.error(`[editorial-team stdout]\n${stdout.slice(-4000)}`);
  if (stderr.trim()) console.error(`[editorial-team stderr]\n${stderr.slice(-4000)}`);
  const tail = (stderr.trim() || stdout.trim() || "no output").slice(-800);
  return {
    ok: res.status === 0,
    detail:
      res.status === 0
        ? "editorial team completed"
        : `docker agent exited ${res.status ?? "null"}${res.error ? ` (${res.error.message})` : ""}: ${tail}`,
  };
}

function loadPackages(dir: string): { slug: string; pkg: ArticlePackage; verdicts: Verdict[] }[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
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

  const state: RunState = {
    date: today(),
    startedAt,
    finishedAt: startedAt,
    dockerAgentVersion: dockerAgentVersion(),
    model: offline ? "offline-fixture" : MODEL,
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

  const packages = loadPackages(packagesDir).slice(0, LIMITS.maxArticlesPerRun);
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
