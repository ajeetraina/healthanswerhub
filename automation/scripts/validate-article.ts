/**
 * Publication gate (deterministic).
 *
 * Owner decision 2026-12-20: the daily pipeline must PUSH content, not block it.
 * Only the checks the site build genuinely needs are BLOCKING (see
 * BLOCKING_GATES): a parseable package, a known category (routes depend on it),
 * a unique slug and src/lib/publication.isPublishable(). Every other check
 * (word count, sections, SEO lengths, source authority/reachability, claim
 * mapping, duplicate intent, validator verdicts, risk level) is still evaluated
 * and reported, but is ADVISORY and never stops a publish.
 *
 * Common LLM slips (over-long SEO fields, missing alt text, too few tags) are
 * auto-repaired by coercePackage() instead of failing the package.
 *
 *   bun automation/scripts/validate-article.ts <package.json> [--verdicts v.json] [--no-net]
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { isPublishable, type Article } from "../../src/lib/publication";
import { faqItems } from "../../src/lib/faq";
import { checkDuplicate } from "./check-duplicates";
import { resolveFeaturedImage } from "./featured-image";
import { verifySources } from "./verify-sources";
import { CATEGORIES, LIMITS, PATHS, SEO, ORIGIN, today } from "./policy";

const referenceSchema = z.object({
  title: z.string().min(3),
  url: z.string().url().startsWith("https://"),
  date: z.string().min(4),
});

export const articlePackageSchema = z.object({
  title: z.string().min(10).max(120),
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(90),
  description: z.string().min(40).max(300),
  category: z.string(),
  subcategory: z.string().default(""),
  tags: z.array(z.string().min(2)).min(1).max(10),
  body: z.string().min(200),
  references: z.array(referenceSchema).min(1),
  claimToSource: z.array(z.object({ claim: z.string(), sourceUrl: z.string() })).default([]),
  seoTitle: z.string().min(10).max(70),
  seoDescription: z.string().min(40).max(160),
  featuredImage: z.string().default(""),
  featuredImageAlt: z.string().min(10).max(160),
  image: z
    .object({
      sourceUrl: z.string().optional(),
      license: z.string().optional(),
      attribution: z.string().optional(),
    })
    .optional(),
  author: z.string().default("HealthAnswerHub Editorial Team"),
  relatedArticles: z.array(z.string()).default([]),
});

export type ArticlePackage = z.infer<typeof articlePackageSchema>;

/**
 * Repair the predictable shape slips a model makes so they never block a
 * publish: truncate over-long title/SEO fields, derive missing SEO fields and
 * alt text from the title/description, and drop invalid tags/references.
 * Returns a new object; non-object input is returned unchanged.
 */
export function coercePackage(raw: unknown): unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const p = { ...(raw as Record<string, unknown>) };
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const clip = (v: string, max: number) =>
    v.length <= max
      ? v
      : v
          .slice(0, max - 1)
          .replace(/\s+\S*$/, "")
          .trimEnd() + "…";

  const title = clip(str(p.title), 120);
  if (title) p.title = title;
  const description = str(p.description) || title;
  if (description) p.description = clip(description, 300);

  const seoTitle = str(p.seoTitle) || title;
  if (seoTitle) p.seoTitle = clip(seoTitle, SEO.seoTitleMax);
  let seoDesc = str(p.seoDescription) || description;
  if (seoDesc.length < SEO.seoDescriptionMin) seoDesc = `${seoDesc} ${title}`.trim();
  if (seoDesc) p.seoDescription = clip(seoDesc, SEO.seoDescriptionMax);
  const alt = str(p.featuredImageAlt) || (title ? `Illustration for: ${title}` : "");
  if (alt) p.featuredImageAlt = clip(alt.length < 10 ? `Illustration for: ${alt}` : alt, 160);

  if (Array.isArray(p.tags)) {
    const tags = [...new Set(p.tags.map(str).filter((t) => t.length >= 2))].slice(0, 10);
    p.tags = tags.length ? tags : [str(p.category) || "health"];
  } else {
    p.tags = [str(p.category) || "health"];
  }
  if (Array.isArray(p.references)) {
    p.references = p.references
      .filter(
        (r): r is Record<string, unknown> =>
          Boolean(r) &&
          typeof r === "object" &&
          str((r as { url?: unknown }).url).startsWith("https://"),
      )
      .map((r) => {
        const url = str(r.url);
        const refTitle = str(r.title);
        const date = str(r.date);
        return {
          ...r,
          url,
          title: refTitle.length >= 3 ? refTitle : new URL(url).hostname,
          date: date.length >= 4 ? date : today(),
        };
      });
  }
  if (!Array.isArray(p.claimToSource)) p.claimToSource = [];
  return p;
}

/** Gates that genuinely stop a publish. Everything else is advisory. */
export const BLOCKING_GATES = new Set([
  "schema_valid",
  "category_known",
  "slug_unique",
  "is_publishable",
]);

export type Gate = { name: string; passed: boolean; detail: string; blocking?: boolean };
export type Verdict = {
  validator: "medical-evidence" | "medical-safety" | "originality-quality";
  slug: string;
  verdict: "pass" | "revise" | "quarantine" | "reject";
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  revisionInstructions?: string[];
};

export type ValidationReport = {
  slug: string;
  decision: "publish" | "revise" | "quarantine" | "reject";
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "UNREVIEWED";
  gates: Gate[];
  revisionInstructions: string[];
};

function wordCount(body: string): number {
  return body.trim().split(/\s+/).filter(Boolean).length;
}

function existingSlugs(): Set<string> {
  const raw = JSON.parse(readFileSync(PATHS.drafts, "utf8")) as Article[];
  return new Set(raw.map((a) => a.slug));
}

export async function validateArticle(
  pkg: unknown,
  verdicts: Verdict[] = [],
  opts: { net?: boolean } = {},
): Promise<ValidationReport> {
  const gates: Gate[] = [];
  const add = (name: string, passed: boolean, detail = "") =>
    gates.push({ name, passed, detail, blocking: BLOCKING_GATES.has(name) });

  // 1. schema_valid (after auto-repairing common shape slips)
  pkg = coercePackage(pkg);
  const parsed = articlePackageSchema.safeParse(pkg);
  const slug = (pkg as { slug?: string })?.slug ?? "unknown";
  if (!parsed.success) {
    add(
      "schema_valid",
      false,
      parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    );
    return { slug, decision: "reject", riskLevel: "UNREVIEWED", gates, revisionInstructions: [] };
  }
  const a = parsed.data;
  add("schema_valid", true);
  add("category_known", CATEGORIES.includes(a.category), a.category);

  // 2. no_todo_markers
  add("no_todo_markers", !a.body.includes("<!-- TODO"), "leftover TODO markers in body");

  // 3. min_word_count
  const words = wordCount(a.body);
  add("min_word_count", words >= LIMITS.minWords, `${words} words (min ${LIMITS.minWords})`);

  // 4. required_sections_present
  const faqs = faqItems(a.body);
  const hasFaq = faqs.length >= 1 && faqs.every((f) => f.answer.length > 0);
  const hasDoctor = /^##\s+when to see a doctor/im.test(a.body);
  const firstPara =
    a.body.split(/\n\s*\n/).find((p) => p.trim() && !p.trim().startsWith("#")) ?? "";
  const hasDirectAnswer = firstPara.trim().length >= 80;
  add(
    "required_sections_present",
    hasFaq && hasDoctor && hasDirectAnswer,
    `faq=${hasFaq} whenToSeeDoctor=${hasDoctor} directAnswer=${hasDirectAnswer}`,
  );

  // 5. structured_data_valid (FAQPage parses from visible content)
  add("structured_data_valid", hasFaq, `${faqs.length} FAQ items parsed`);

  // 6. seo_metadata_valid
  const seoOk =
    a.seoTitle.length <= SEO.seoTitleMax &&
    a.seoDescription.length >= SEO.seoDescriptionMin &&
    a.seoDescription.length <= SEO.seoDescriptionMax;
  add("seo_metadata_valid", seoOk, `title=${a.seoTitle.length} desc=${a.seoDescription.length}`);

  // 7. references_authoritative + references_reachable
  const sources = await verifySources(a.references, { net: opts.net });
  add(
    "references_authoritative",
    sources.checks.every((c) => c.authoritative),
    sources.checks
      .filter((c) => !c.authoritative)
      .map((c) => c.url)
      .join(", ") || "all authoritative",
  );
  add(
    "references_reachable",
    sources.allOk,
    sources.checks
      .filter((c) => !c.ok)
      .map((c) => `${c.url} (${c.status})`)
      .join(", ") || "all reachable",
  );

  // 8. claim_to_source_mapped
  const refUrls = new Set(a.references.map((r) => r.url));
  const unmapped = a.claimToSource.filter((c) => !refUrls.has(c.sourceUrl));
  add(
    "claim_to_source_mapped",
    unmapped.length === 0,
    unmapped.length ? `${unmapped.length} claims cite URLs not in references` : "all claims mapped",
  );

  // 9. slug_unique
  add("slug_unique", !existingSlugs().has(a.slug), a.slug);

  // 10. no_duplicate_intent
  const dup = checkDuplicate({
    title: a.title,
    description: a.description,
    tags: a.tags,
    slug: a.slug,
  });
  add(
    "no_duplicate_intent",
    !dup.isDuplicate,
    dup.bestMatch
      ? `closest=${dup.bestMatch.slug} sim=${dup.bestMatch.titleSimilarity.toFixed(2)}`
      : "no close match",
  );

  // 11. image_license_recorded
  const img = resolveFeaturedImage(a, false);
  add("image_license_recorded", Boolean(img.license.license), img.license.license);

  // 12. is_publishable (construct the real Article record and reuse repo logic)
  const record: Article = {
    title: a.title,
    slug: a.slug,
    description: a.description,
    category: a.category,
    status: "published",
    author: a.author,
    publishedDate: today(),
    updatedDate: today(),
    featuredImage: img.featuredImage,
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
    relatedArticles: a.relatedArticles,
    seoTitle: a.seoTitle,
    seoDescription: a.seoDescription,
    canonicalUrl: `${ORIGIN}/blog/${a.slug}/`,
    subcategory: a.subcategory,
    body: a.body,
  };
  add("is_publishable", isPublishable(record), "src/lib/publication.isPublishable()");

  // 13-15. Independent validator verdicts (fail-closed when missing).
  const vmap = new Map(verdicts.map((v) => [v.validator, v]));
  const ev = vmap.get("medical-evidence");
  const sv = vmap.get("medical-safety");
  const qv = vmap.get("originality-quality");
  add(
    "medical_evidence_pass",
    ev?.verdict === "pass",
    ev ? `verdict=${ev.verdict}` : "MISSING (fail-closed)",
  );
  add(
    "medical_safety_pass",
    sv?.verdict === "pass" && sv?.riskLevel === "LOW",
    sv ? `verdict=${sv.verdict} risk=${sv.riskLevel}` : "MISSING (fail-closed)",
  );
  add(
    "quality_pass",
    qv?.verdict === "pass",
    qv ? `verdict=${qv.verdict}` : "MISSING (fail-closed)",
  );

  // --- Decision ------------------------------------------------------------
  // Only BLOCKING gates decide; advisory failures are reported, never enforced.
  const riskLevel = (sv?.riskLevel ?? "UNREVIEWED") as ValidationReport["riskLevel"];
  const blockingPassed = gates.filter((g) => g.blocking).every((g) => g.passed);
  const revisionInstructions = verdicts.flatMap((v) => v.revisionInstructions ?? []);
  const decision: ValidationReport["decision"] = blockingPassed ? "publish" : "reject";

  return { slug: a.slug, decision, riskLevel, gates, revisionInstructions };
}

if (import.meta.main) {
  const file = process.argv[2];
  const net = !process.argv.includes("--no-net");
  const vIdx = process.argv.indexOf("--verdicts");
  if (!file) {
    console.error(
      "Usage: bun automation/scripts/validate-article.ts <package.json> [--verdicts v.json] [--no-net]",
    );
    process.exit(1);
  }
  const pkg = JSON.parse(readFileSync(file, "utf8"));
  const verdicts: Verdict[] =
    vIdx !== -1 && process.argv[vIdx + 1]
      ? JSON.parse(readFileSync(process.argv[vIdx + 1], "utf8"))
      : [];
  const report = await validateArticle(pkg, verdicts, { net });
  console.log(JSON.stringify(report, null, 2));
  const summary = report.gates
    .filter((g) => !g.passed)
    .map(
      (g) => `  ${g.blocking ? "✗" : "⚠"} ${g.name}: ${g.detail}${g.blocking ? "" : " (advisory)"}`,
    );
  if (summary.length) console.error(`\nFailed checks:\n${summary.join("\n")}`);
  console.error(`\nDECISION: ${report.decision.toUpperCase()} (risk ${report.riskLevel})`);
  process.exit(report.decision === "publish" ? 0 : 2);
}
