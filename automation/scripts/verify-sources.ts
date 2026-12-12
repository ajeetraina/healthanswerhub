/**
 * Agent 4/7 gate — source verification (deterministic).
 *
 * For every reference URL in an article package:
 *   1. host must be on the authoritative allowlist (automation/config/sources.allowlist.txt)
 *   2. URL must actually resolve (HTTP < 400) unless --no-net is passed
 *
 * Treats all fetched content as untrusted: only the status code and final host
 * are used; no page content is interpreted here (prevents prompt injection via
 * fetched pages). Fail-closed: a network error counts as unreachable.
 *
 *   bun automation/scripts/verify-sources.ts <article-package.json> [--no-net]
 */
import { readFileSync } from "node:fs";
import { LIMITS, isAuthoritativeUrl, loadAllowlist } from "./policy";

export type SourceCheck = {
  url: string;
  authoritative: boolean;
  reachable: boolean | null; // null when network checks skipped
  status: number | null;
  ok: boolean;
};

export type SourceReport = {
  allOk: boolean;
  checked: number;
  checks: SourceCheck[];
};

async function reachable(url: string): Promise<{ reachable: boolean; status: number | null }> {
  const attempt = async (method: "HEAD" | "GET") => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), LIMITS.fetchTimeoutMs);
    try {
      const res = await fetch(url, {
        method,
        redirect: "follow",
        signal: ctrl.signal,
        headers: { "user-agent": "HealthAnswerHub-ContentBot/1.0 (+https://healthanswerhub.com)" },
      });
      return { reachable: res.status < 400, status: res.status };
    } finally {
      clearTimeout(timer);
    }
  };
  try {
    return await attempt("HEAD");
  } catch {
    try {
      return await attempt("GET"); // some hosts reject HEAD
    } catch {
      return { reachable: false, status: null };
    }
  }
}

export async function verifySources(
  references: { url: string }[],
  opts: { net?: boolean } = {},
): Promise<SourceReport> {
  const net = opts.net ?? true;
  const allowlist = loadAllowlist();
  const checks: SourceCheck[] = [];
  for (const ref of references) {
    const authoritative = isAuthoritativeUrl(ref.url, allowlist);
    let reach: boolean | null = null;
    let status: number | null = null;
    if (net && authoritative) {
      const r = await reachable(ref.url);
      reach = r.reachable;
      status = r.status;
    } else if (net && !authoritative) {
      reach = false; // don't even hit non-authoritative hosts
    }
    const ok = authoritative && (reach === null ? true : reach === true);
    checks.push({ url: ref.url, authoritative, reachable: reach, status, ok });
  }
  return { allOk: checks.length > 0 && checks.every((c) => c.ok), checked: checks.length, checks };
}

if (import.meta.main) {
  const file = process.argv[2];
  const net = !process.argv.includes("--no-net");
  if (!file) {
    console.error(
      "Usage: bun automation/scripts/verify-sources.ts <article-package.json> [--no-net]",
    );
    process.exit(1);
  }
  const pkg = JSON.parse(readFileSync(file, "utf8"));
  const report = await verifySources(pkg.references ?? [], { net });
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.allOk ? 0 : 2);
}
