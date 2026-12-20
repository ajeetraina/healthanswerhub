/**
 * Agent 11 — Publisher (deterministic, trusted). The ONLY component that writes
 * to the content store or triggers the build. It:
 *   1. RE-validates the package (only build-critical gates block; see validate-article).
 *   2. Resolves + writes the featured image (licensed/approved/generated).
 *   3. Writes content/blog/<slug>.md and upserts the record in
 *      content/editorial-drafts.json with status "published".
 *   4. Runs `bun run content:validate` (generate-discovery) which re-checks
 *      isPublishable for ALL published records and regenerates sitemap/RSS/llms.
 *   5. On any failure, rolls back the record + markdown it added.
 *
 * Writes JSON with JSON.stringify (node/Bun) to preserve the unicode em-dashes /
 * smart-quotes already stored raw in editorial-drafts.json.
 *
 *   bun automation/scripts/publish-article.ts <package.json> --verdicts v.json [--live]
 *
 * Without --live it performs a DRY RUN: full validation, zero writes to content/.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Article } from "../../src/lib/publication";
import { resolveFeaturedImage } from "./featured-image";
import {
  coercePackage,
  validateArticle,
  type ArticlePackage,
  type Verdict,
} from "./validate-article";
import { ORIGIN, PATHS, REPO_ROOT, today } from "./policy";

export type PublishResult = {
  slug: string;
  published: boolean;
  dryRun: boolean;
  decision: string;
  url: string;
  reason: string;
};

function buildRecord(a: ArticlePackage, featuredImage: string, words: number): Article {
  return {
    title: a.title,
    slug: a.slug,
    description: a.description,
    category: a.category,
    status: "published",
    author: a.author ?? "HealthAnswerHub Editorial Team",
    publishedDate: today(),
    updatedDate: today(),
    featuredImage,
    featuredImageAlt: a.featuredImageAlt,
    references: a.references,
    sponsored: false,
    sponsorName: "",
    disclosure: "",
    medicalReviewer: "",
    reviewedDate: "",
    language: "en",
    country: "global",
    readingTime: Math.max(3, Math.round(words / 200)),
    tags: a.tags,
    relatedArticles: a.relatedArticles ?? [],
    seoTitle: a.seoTitle,
    seoDescription: a.seoDescription,
    canonicalUrl: `${ORIGIN}/blog/${a.slug}/`,
    subcategory: a.subcategory ?? "",
    body: "",
  };
}

export async function publishArticle(
  pkg: ArticlePackage,
  verdicts: Verdict[],
  opts: { live?: boolean; net?: boolean } = {},
): Promise<PublishResult> {
  const live = opts.live ?? false;
  // Publish exactly what the gate evaluated (with auto-repaired fields).
  pkg = coercePackage(pkg) as ArticlePackage;
  const url = `${ORIGIN}/blog/${pkg.slug}/`;
  const base = { slug: pkg.slug, dryRun: !live, url };

  // 1. Re-validate — never trust a prior verdict.
  const report = await validateArticle(pkg, verdicts, { net: opts.net });
  if (report.decision !== "publish") {
    return {
      ...base,
      published: false,
      decision: report.decision,
      reason: `gate decision was ${report.decision}; not publishing`,
    };
  }

  const words = pkg.body.trim().split(/\s+/).filter(Boolean).length;
  const img = resolveFeaturedImage(pkg, live); // write image only when live
  const record = buildRecord(pkg, img.featuredImage, words);
  const mdPath = join(PATHS.blogDir, `${pkg.slug}.md`);

  if (!live) {
    return {
      ...base,
      published: false,
      decision: "publish",
      reason: `DRY RUN ok — would write ${mdPath} + upsert record + featuredImage ${img.featuredImage}`,
    };
  }

  // 2/3. Writes.
  const draftsRaw = readFileSync(PATHS.drafts, "utf8");
  const drafts = JSON.parse(draftsRaw) as Article[];
  if (drafts.some((d) => d.slug === pkg.slug)) {
    return {
      ...base,
      published: false,
      decision: "reject",
      reason: "slug already exists (not overwriting)",
    };
  }
  const hadMd = existsSync(mdPath);
  drafts.push(record);
  writeFileSync(PATHS.drafts, JSON.stringify(drafts, null, 2) + "\n");
  writeFileSync(mdPath, pkg.body.endsWith("\n") ? pkg.body : pkg.body + "\n");

  // 4. Build/validate gate.
  const res = spawnSync("bun", ["run", "content:validate"], { cwd: REPO_ROOT, encoding: "utf8" });
  if (res.status !== 0) {
    // 5. Roll back.
    writeFileSync(PATHS.drafts, draftsRaw);
    if (!hadMd) rmSync(mdPath, { force: true });
    return {
      ...base,
      published: false,
      decision: "reject",
      reason: `content:validate failed, rolled back:\n${(res.stderr || res.stdout || "").slice(-800)}`,
    };
  }

  return {
    ...base,
    published: true,
    decision: "publish",
    reason: "published and discovery regenerated",
  };
}

if (import.meta.main) {
  const file = process.argv[2];
  const live = process.argv.includes("--live");
  const net = !process.argv.includes("--no-net");
  const vIdx = process.argv.indexOf("--verdicts");
  if (!file) {
    console.error(
      "Usage: bun automation/scripts/publish-article.ts <package.json> [--verdicts v.json] [--live]",
    );
    process.exit(1);
  }
  const pkg = JSON.parse(readFileSync(file, "utf8"));
  const verdicts: Verdict[] =
    vIdx !== -1 && process.argv[vIdx + 1]
      ? JSON.parse(readFileSync(process.argv[vIdx + 1], "utf8"))
      : [];
  const result = await publishArticle(pkg, verdicts, { live, net });
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.published || (result.dryRun && result.decision === "publish") ? 0 : 2);
}
