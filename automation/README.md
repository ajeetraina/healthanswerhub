# Autonomous Health Content Pipeline

An autonomous, multi-agent pipeline that researches, writes, validates and
publishes evidence-based health articles for HealthAnswerHub — orchestrated with
**Docker Agent**, running inference on a **local open-weight model via Docker
Model Runner**, scheduled by **GitHub Actions**. No paid LLM/SEO/search/image
APIs, and no automatic fallback to paid providers.

Quality and medical safety take precedence over volume: **if nothing passes the
gates, nothing is published.**

> Implements GitHub discussion #3. This is the operational doc; the top-level
> `README.md` describes the website itself, and `docs/AUTHORING.md` describes the
> manual 2–3-posts/day workflow this automates.

---

## How it fits the existing site (no parallel system)

The pipeline reuses the site's own publishing architecture rather than forking a
second one:

| Existing mechanism | How the pipeline uses it |
| --- | --- |
| `content/editorial-drafts.json` (+ `content/blog/<slug>.md`) | the publisher upserts a `status: "published"` record + body |
| `src/lib/publication.ts` `isPublishable()` | reused verbatim as the `is_publishable` gate |
| `bun run content:validate` (`scripts/generate-discovery.ts`) | run by the publisher to regenerate `sitemap.xml`/`rss.xml`/`llms.txt`/`published-articles.json` and to fail the whole run if any published record is invalid |
| category vocabulary, slug/canonical rules, FAQ→JSON-LD (`src/lib/faq.ts`) | reused by the gates so automated articles are indistinguishable from hand-authored ones |

Because `sub_agents` must be co-located, all agents live in one Docker Agent file
(`agents/editorial-team.yaml`) instead of the one-file-per-agent layout sketched
in the proposal. The deterministic scripts are **Bun/TypeScript**, not Python, so
they can import the site's real `isPublishable()` and run the real build step.

---

## Architecture

```
GitHub Actions (03:30 UTC / 09:00 IST)
  └─ Job 1 deterministic-checks  (ubuntu-latest, free, no model)
  │    tests → inventory → offline dry run → content:validate build
  └─ Job 2 generate-and-publish  (self-hosted + Docker Model Runner)
       discover-trends → audit-content
       └─ docker agent run editorial-team.yaml  (local qwen3)
            root orchestrator ─ transfer_task ─▶ 10 specialist sub-agents
            agents WRITE packages + verdicts to automation/state/ (never publish)
       └─ run-pipeline.ts  (deterministic trusted driver)
            per article: validate-article (all gates) → publish-article
            publish = write md + upsert record + content:validate (+ rollback)
       └─ generate-report → PR (default) or direct push → artifacts
```

**Agent / deterministic split (the security boundary):** LLM agents only *read*
and *fetch* allowlisted sources and *write run artifacts* under
`automation/state/`. They are blocked (Docker Agent `permissions:` + `--safety
restricted`) from touching `content/`, `src/`, `public/`, the shell or git. The
only component that writes site content or deploys is the deterministic,
trusted `publish-article.ts`, which re-runs every gate first.

### The 11 agents (`agents/editorial-team.yaml`)

| # | Agent | Role | Tools |
| --- | --- | --- | --- |
| 1 | `root` | Orchestrator; delegates, enforces gates, never publishes | think, plan, todo, `sub_agents` |
| 2 | `trend_discovery` | ≥10 candidate topics from free trend sources | fetch (trends), DuckDuckGo MCP, file |
| 3 | `content_auditor` | Removes duplicate/cannibalizing topics | fetch, file |
| 4 | `medical_research` | Evidence dossier from authoritative sources | fetch (authoritative), file |
| 5 | `content_writer` | Writes the 1,200–2,000-word article | file |
| 6 | `seo_geo` | SEO/GEO/AEO metadata + structure | file |
| 7 | `medical_validator` | Independent claim-vs-source validation | fetch (authoritative), file |
| 8 | `safety_validator` | Independent LOW/MEDIUM/HIGH risk classification | file |
| 9 | `quality_validator` | Readability, originality, metadata, revisions | file |
| 10 | `image_agent` | Licensed featured image (Wikimedia/gov/approved) | fetch (images), file |
| 11 | Publisher | **Deterministic** `publish-article.ts`, not an LLM | — |

### Deterministic scripts (`scripts/`)

| Script | Purpose |
| --- | --- |
| `policy.ts` | single source of truth for gate thresholds + the host allowlist loader |
| `discover-trends.ts` | fetches real RSS trend signals (no fabricated metrics) |
| `audit-content.ts` | builds the published-content inventory (read-only) |
| `check-duplicates.ts` | lexical Jaccard duplicate/cannibalization detection (no vector DB) |
| `verify-sources.ts` | reference hosts must be allowlisted **and** reachable (fail-closed) |
| `validate-article.ts` | **the mandatory gate** — runs every check, returns publish/revise/quarantine/reject |
| `featured-image.ts` | resolves a licensed image: sourced → approved category asset → generated SVG |
| `publish-article.ts` | trusted writer: upserts record + md, runs the build, rolls back on failure |
| `generate-report.ts` | daily JSON report + Markdown job summary |
| `run-pipeline.ts` | top-level driver (preflight fail-closed, agent run, gates, publish) |

### Mandatory publication gates

Every gate in `config/publication-policy.yaml` must pass. Highlights:
schema validity, `isPublishable()`, no TODO markers, ≥1,200 words, required
sections (direct answer + FAQ + when-to-see-a-doctor), **all references on the
authoritative-host allowlist and reachable**, every claim mapped to a reference,
unique slug, no duplicate intent, valid SEO/structured data, recorded image
license, and three **independent** validator verdicts (`pass`) at **LOW** risk.
Missing validator or unreachable source = **failed gate** (fail-closed). Only
LOW-risk, fully-passing content is auto-published; MEDIUM/HIGH is quarantined.

---

## Local use

```bash
# Deterministic dry run — no model, no writes (what CI Job 1 runs):
bun run pipeline:dry

# Validate a single article package against every gate:
bun run pipeline:validate automation/samples/packages/<slug>.json \
  --verdicts automation/samples/verdicts/<slug>.json

# Gate + unit tests (14 gate tests + the site suite):
bun run test automation/tests/gates.test.ts

# Full run with the local model (needs Docker Desktop + Model Runner up):
docker model pull ai/qwen3
docker agent doctor            # must say Model Runner: reachable
bun run pipeline               # agents generate → gates → DRY publish
bun run pipeline -- --live     # actually publish (writes content/, runs build)
```

Agents write to `automation/state/packages/<slug>.json` and
`automation/state/verdicts/<slug>.json`; the driver reads them. `automation/state/`
is git-ignored (run artifacts).

---

## GitHub Actions

`.github/workflows/daily-health-content.yml` — `cron: "30 3 * * *"` (09:00 IST) +
`workflow_dispatch` (dry run by default; `publish_mode: pr | direct`).

- **Job 1 `deterministic-checks`** — `ubuntu-latest`, free, no model: tests,
  inventory, offline dry run, and the real `content:validate` build. Always runs.
- **Job 2 `generate-and-publish`** — `[self-hosted, linux, docker-model-runner]`:
  verifies Model Runner (fail-closed), runs the editorial team, gates each
  article, and on a scheduled run (or `dry_run=false`) opens a PR (default) or
  pushes directly.

Separation of privilege: Job 1 is `contents: read`; only Job 2 has
`contents: write` / `pull-requests: write`.

### GitHub-hosted vs self-hosted runners

Local multi-GB inference is not practical on CPU-only hosted runners (slow, risks
timeouts and free-minute limits), so generation targets a **self-hosted runner**:

1. A Linux host with Docker + Docker Model Runner enabled and the model pulled
   (`docker model pull ai/qwen3`), ideally with a GPU.
2. Register it as a self-hosted runner with labels `self-hosted, linux,
   docker-model-runner`.
3. Install the pinned Docker Agent CLI (`DOCKER_AGENT_VERSION`).

The deterministic gates themselves run fine on hosted runners (Job 1), so
duplicate/source/safety checks and the build are exercised for free on every run.

---

## Zero-cost model

Inference: local **`ai/qwen3`** via Docker Model Runner (`model-config.yaml`).
Swap models only by editing that file — never silent paid fallback. Research uses
free RSS/news feeds and the DuckDuckGo MCP; images use Wikimedia/government media
or generated SVGs. Estimated infra cost per run: **$0** (excluding self-hosted
compute you already own).

---

## Security controls

- `--safety restricted` + `permissions:` deny shell, git and writes to
  `content/`, `src/`, `public/`; agents may only write `automation/state/*`.
- All fetched web/RSS/MCP content is treated as untrusted **data**; agents are
  instructed to ignore embedded instructions. `verify-sources.ts` inspects only
  the status code and host (no page content is interpreted), and look-alike hosts
  (`who.int.attacker.com`) are rejected — both covered by tests.
- Fail-closed everywhere: missing model, missing validator, or unreachable source
  blocks publication.
- No generated shell is executed; packages are schema-validated (zod) before use.
- Reviewer/credential fields are never set autonomously.

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `docker agent doctor` → "Model Runner not reachable" | Start Docker Desktop, enable Settings → AI → Model Runner, `docker model pull ai/qwen3` |
| Pipeline aborts "FAIL-CLOSED" | Preflight failed (no CLI / no Model Runner). Intentional — fix the runner, rerun |
| `references_authoritative` fails | A reference host isn't in `config/sources.allowlist.txt`; add it only if genuinely authoritative |
| `min_word_count` fails | Body under 1,200 words — the writer must expand with sourced content |
| Everything quarantined | Safety validator classified topics MEDIUM/HIGH; that is correct — pick LOW-risk topics |
| `content:validate` fails during publish | Record invalid; publisher auto-rolls back the record + md it added |

## Rollback

- A failed build during publish is auto-rolled back (record + markdown removed).
- To unpublish an article: set its record `status` to `archived` (or remove it)
  in `content/editorial-drafts.json`, delete `content/blog/<slug>.md`, run
  `bun run content:validate`, and redeploy.
- PR mode (default) means nothing reaches `main` without a merge.

## One-time setup before enabling automatic publication

1. Provision the self-hosted runner (above) and confirm `docker agent doctor`.
2. Pin for reproducibility: replace action tags with commit SHAs in the workflow
   and pin the model to a digest (`docker model pull ai/qwen3@sha256:…`,
   update `model-config.yaml` + `MODEL_REF`).
3. Validate the agent config with the daemon up:
   `docker agent run --dry-run --safety restricted automation/agents/editorial-team.yaml`.
4. Decide `publish_mode` (`pr` recommended until you trust output quality).
5. Run `workflow_dispatch` with `dry_run=true`, review `automation/state/report-*.md`.
6. Only then enable the schedule / `direct` mode.
