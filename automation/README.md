# Autonomous Health Content Pipeline

An autonomous, multi-agent pipeline that researches, writes, validates and
publishes evidence-based health articles for HealthAnswerHub — orchestrated with
**Docker Agent**, running inference on **NVIDIA's free, OpenAI-compatible cloud
API** (`build.nvidia.com`), scheduled by **GitHub Actions**. Runs entirely on
free GitHub-hosted runners — no local model and no self-hosted runner. It uses a
**free** API key (`nvapi-...`), not a paid provider: no OpenAI/Anthropic/Gemini
billing and no automatic paid fallback. An optional fully-local Docker Model
Runner path is kept as a fallback.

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
  └─ Job 2 generate-and-publish  (ubuntu-latest, free; needs NVIDIA_API_KEY)
       discover-trends → audit-content
       └─ docker agent run editorial-team.yaml  (NVIDIA cloud model)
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
| `featured-image.ts` | resolves a licensed image: sourced and not used by another article → generated SVG; covers are never repeated |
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

# Full run with the NVIDIA cloud model (get a free key at build.nvidia.com):
export NVIDIA_API_KEY=nvapi-...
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
- **Job 2 `generate-and-publish`** — `ubuntu-latest` (free), requires the
  `NVIDIA_API_KEY` secret (fail-closed if absent): installs the Docker Agent CLI,
  runs the editorial team on the NVIDIA cloud model, gates each article, and on a
  scheduled run (or `dry_run=false`) opens a PR (default) or pushes directly.

Separation of privilege: Job 1 is `contents: read`; only Job 2 has
`contents: write` / `pull-requests: write`.

### Setup: the NVIDIA_API_KEY secret

1. Sign in at <https://build.nvidia.com> (free NVIDIA Developer Program, no card)
   and create an API key (`nvapi-...`). Free tier: 1,000 credits, ~40 req/min.
2. Add it as a repo/org secret named `NVIDIA_API_KEY`
   (`gh secret set NVIDIA_API_KEY`).
3. That's it — Job 2 runs on free hosted runners. No self-hosted runner needed.

**Optional local fallback:** to run fully offline instead, point the agents at the
`local` model in `editorial-team.yaml`, register a self-hosted runner with Docker
Model Runner + `docker model pull ai/qwen3`, and change Job 2's `runs-on`.

---

## Zero-cost model

Inference: **NVIDIA Build** (`build.nvidia.com`) via a custom OpenAI-compatible
provider (`model-config.yaml`) — a free API key, not paid billing. Default model
`nvidia/nemotron-3.5-lightning-30b-a3b`; swap for any tool-capable model from the
catalog by editing `model-config.yaml` + `editorial-team.yaml`. Research uses free
RSS/news feeds and the DuckDuckGo MCP; images use Wikimedia/government media or
generated SVGs. Estimated infra cost per run: **$0** within the free tier.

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
| Job 2 fails "NVIDIA_API_KEY secret is not set" | Add a free key from <https://build.nvidia.com> as the `NVIDIA_API_KEY` secret |
| Pipeline aborts "FAIL-CLOSED" | Preflight failed (no `docker agent` CLI, or no `NVIDIA_API_KEY` and no local Model Runner). Intentional — set the key, rerun |
| NVIDIA 401 / 429 | Invalid/expired key, or free-tier rate limit (~40 req/min) / credits exhausted — wait or rotate the key |
| Unknown model id from NVIDIA | The catalog changes; pick a current tool-capable model from build.nvidia.com and update `editorial-team.yaml` + `model-config.yaml` |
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

1. Add the `NVIDIA_API_KEY` secret (free key from <https://build.nvidia.com>).
2. Confirm a tool-capable model id in `editorial-team.yaml` + `model-config.yaml`
   against the current build.nvidia.com catalog.
3. Pin for reproducibility: replace action tags with commit SHAs in the workflow;
   confirm the Docker Agent release asset URL for `DOCKER_AGENT_VERSION`.
4. Validate the agent config locally with Docker running:
   `NVIDIA_API_KEY=... docker agent run --dry-run --safety restricted automation/agents/editorial-team.yaml`.
5. Decide `publish_mode` (`pr` recommended until you trust output quality).
6. Run `workflow_dispatch` with `dry_run=true`, review `automation/state/report-*.md`.
7. Only then enable the schedule / `direct` mode.

---

## WHO announcement monitor (`/global-health/who`)

A separate, smaller daily job keeps the WHO hub page fresh. It is independent
of the editorial team above.

| Piece | Path |
| --- | --- |
| Page | `src/routes/global-health.who.tsx` + `src/components/health/who-hub.tsx` |
| Data (source of truth) | `content/who-updates.json` (written only by the monitor) |
| Browser data | `src/generated/who-updates.json` (publishable records only, via `content:validate`) |
| Monitor | `automation/scripts/who-monitor.ts` |
| Gates | `automation/scripts/who-validate.ts` + `src/lib/who-updates.ts` |
| Tests | `automation/tests/who-monitor.test.ts` |
| Workflow | `.github/workflows/who-monitor.yml` (10:00 IST daily, publishes directly to `main`) |

Per new item in WHO's news feed (`https://www.who.int/rss-feeds/news-english.xml`):

1. Fetch the WHO page (must stay on `who.int`) and convert it to plain text.
2. The model (`OPENAI_API_KEY`, else `NVIDIA_API_KEY`; override with
   `WHO_MONITOR_MODEL`) drafts a 60 to 120 word summary and 3 to 4 key points,
   each with a supporting sentence copied from the page.
3. Deterministic gates: every supporting sentence must appear word for word on
   the page, every number in a key point must be in its supporting sentence,
   every number in the summary must be on the page, and there must be no dosing,
   endorsement or overclaiming language. Items WHO publishes about internal
   business are marked not relevant and skipped.
4. A second, separate model call checks every sentence against the page. Any
   unsupported or missing verdict fails the item.
5. Only fully passing items are added. The workflow then runs
   `content:validate`, the full test suite and the build before pushing.

Run locally: `bun automation/scripts/who-monitor.ts --dry-run --limit 3`.
Results for each run are in `automation/state/who-monitor-report.json` (and the
workflow's job summary and artifact).

To correct or withdraw a summary, edit its record in `content/who-updates.json`
(fix the text, or set `"status": "withdrawn"` to hide it) and run
`bun run content:validate`. The monitor never re-adds an id that already exists.
