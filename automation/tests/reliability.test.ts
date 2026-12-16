/**
 * Reliability & cost-control tests for the pipeline driver (PR: Growth Engine v2
 * foundation). Covers model resolution, the pre-run budget guard, bounded
 * timeout/retry config, the honest cost line in the report, and the fail-closed
 * --offline+--live guard (run as a real subprocess — no model invoked).
 */
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  agentMaxAttempts,
  agentTimeoutMs,
  estimateRunCostUsd,
  maxRunUsd,
  resolveModel,
  REPO_ROOT,
} from "../scripts/policy";
import { toMarkdown, type RunState } from "../scripts/generate-report";

describe("resolveModel", () => {
  it("defaults the OpenAI model to gpt-4o-mini and labels it truthfully", () => {
    const m = resolveModel({ OPENAI_API_KEY: "x" } as NodeJS.ProcessEnv);
    expect(m.provider).toBe("openai");
    expect(m.modelId).toBe("gpt-4o-mini");
    expect(m.label).toBe("openai/gpt-4o-mini (OpenAI API)");
  });
  it("honours an OPENAI_MODEL override (no gpt-5.1-mini phantom)", () => {
    const m = resolveModel({
      OPENAI_API_KEY: "x",
      OPENAI_MODEL: "gpt-4.1-mini",
    } as NodeJS.ProcessEnv);
    expect(m.modelId).toBe("gpt-4.1-mini");
    expect(m.label).toContain("gpt-4.1-mini");
  });
  it("falls back to NVIDIA then local when no OpenAI key is set", () => {
    expect(resolveModel({ NVIDIA_API_KEY: "y" } as NodeJS.ProcessEnv).provider).toBe("nvidia");
    expect(resolveModel({} as NodeJS.ProcessEnv).provider).toBe("local");
  });
});

describe("budget guard", () => {
  it("estimates a positive worst-case spend for a billed OpenAI model", () => {
    const est = estimateRunCostUsd("openai", "gpt-4o-mini");
    expect(est).toBeGreaterThan(0);
  });
  it("treats NVIDIA free tier and local models as $0", () => {
    expect(estimateRunCostUsd("nvidia", "nvidia/nemotron")).toBe(0);
    expect(estimateRunCostUsd("local", "ai/qwen3:latest")).toBe(0);
  });
  it("uses a conservative (expensive) estimate for an unknown OpenAI model", () => {
    const known = estimateRunCostUsd("openai", "gpt-4o-mini");
    const unknown = estimateRunCostUsd("openai", "some-future-model");
    expect(unknown).toBeGreaterThan(known); // fallback priced like gpt-4o, not free
  });
  it("defaults the ceiling and honours OPENAI_MAX_USD", () => {
    expect(maxRunUsd({} as NodeJS.ProcessEnv)).toBe(0.5);
    expect(maxRunUsd({ OPENAI_MAX_USD: "2.5" } as NodeJS.ProcessEnv)).toBe(2.5);
    expect(maxRunUsd({ OPENAI_MAX_USD: "-1" } as NodeJS.ProcessEnv)).toBe(0.5); // invalid → default
  });
  it("a cheap model stays under the default ceiling", () => {
    expect(estimateRunCostUsd("openai", "gpt-4o-mini")).toBeLessThanOrEqual(
      maxRunUsd({} as NodeJS.ProcessEnv),
    );
  });
});

describe("bounded timeout & retry config", () => {
  it("defaults to a bounded timeout well under a full runner", () => {
    expect(agentTimeoutMs({} as NodeJS.ProcessEnv)).toBe(25 * 60 * 1000);
    expect(agentTimeoutMs({ AGENT_TIMEOUT_MS: "60000" } as NodeJS.ProcessEnv)).toBe(60000);
  });
  it("defaults to >=2 attempts and honours overrides", () => {
    expect(agentMaxAttempts({} as NodeJS.ProcessEnv)).toBe(2);
    expect(agentMaxAttempts({ AGENT_MAX_ATTEMPTS: "1" } as NodeJS.ProcessEnv)).toBe(1);
    expect(agentMaxAttempts({ AGENT_MAX_ATTEMPTS: "0" } as NodeJS.ProcessEnv)).toBe(2); // invalid → default
  });
});

describe("report cost line is honest", () => {
  const base: RunState = {
    date: "2026-12-16",
    startedAt: "t0",
    finishedAt: "t1",
    dockerAgentVersion: "v1",
    model: "openai/gpt-4o-mini (OpenAI API)",
    dryRun: true,
    candidateTopics: [],
    selectedTopics: [],
    rejectedTopics: [],
    articles: [],
    quarantined: [],
    errors: [],
    warnings: [],
  };
  it("reports an estimated spend when a billed model is used", () => {
    const md = toMarkdown({ ...base, estimatedCostUsd: 0.42 });
    expect(md).toContain("Estimated model spend: ≤ $0.42");
    expect(md).not.toContain("Infrastructure cost: $0");
  });
  it("reports $0 for a free/offline run", () => {
    const md = toMarkdown({ ...base, model: "offline-fixture", estimatedCostUsd: 0 });
    expect(md).toContain("Infrastructure cost: $0");
  });
});

describe("fail-closed: --offline + --live is refused (subprocess)", () => {
  it("exits non-zero and publishes nothing", () => {
    const res = spawnSync(
      "bun",
      [join(REPO_ROOT, "automation", "scripts", "run-pipeline.ts"), "--offline", "--live"],
      { cwd: REPO_ROOT, encoding: "utf8", timeout: 60_000 },
    );
    expect(res.status).toBe(1);
    expect(`${res.stderr}${res.stdout}`).toMatch(/FAIL-CLOSED/);
  });
});
