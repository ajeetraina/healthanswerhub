/**
 * Mandatory publication gate (deterministic). This is the enforcement point the
 * spec requires: an LLM confidence score is never sufficient on its own.
 *
 * Runs every gate in automation/config/publication-policy.yaml against an
 * article package + independent validator verdicts, then returns a decision:
 *   publish | revise | quarantine | reject
 *
 * Fail-closed: a missing validator verdict or unreachable source counts as a
 * FAILED gate. Only LOW-risk, fully-passing content returns "publish".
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
import { ALLOWED_PUBLISH_RISK, CATEGORIES, LIMITS, PATHS, SEO, ORIGIN, today } from "./policy";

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
  tags: z.array(z.string().min(2)).min(3).max(10),
  body: z.string().min(1200),
  references: z.array(referenceSchema).min(LIMITS.minReferences),
  claimToSource: z
    .array(
      z.object({ claim: z.string().min(5), sourceUrl: z.string().url().startsWith("https://") }),
    )
    .min(1),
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

export type Gate = { name: string; passed: boolean; detail: string };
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
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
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
  const add = (name: string, passed: boolean, detail = "") => gates.push({ name, passed, detail });

  // 1. schema_valid
  const parsed = articlePackageSchema.safeParse(pkg);
  const slug = (pkg as { slug?: string })?.slug ?? "unknown";
  if (!parsed.success) {
    add(
      "schema_valid",
      false,
      parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    );
    return { slug, decision: "reject", riskLevel: "HIGH", gates, revisionInstructions: [] };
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
  const riskLevel = (sv?.riskLevel ?? "HIGH") as "LOW" | "MEDIUM" | "HIGH";
  const allPassed = gates.every((g) => g.passed);
  const anyQuarantine =
    [ev, sv, qv].some((v) => v?.verdict === "quarantine") || !ALLOWED_PUBLISH_RISK.has(riskLevel);
  const anyRevise = [ev, sv, qv].some((v) => v?.verdict === "revise");
  const revisionInstructions = verdicts.flatMap((v) => v.revisionInstructions ?? []);

  let decision: ValidationReport["decision"];
  if (allPassed && ALLOWED_PUBLISH_RISK.has(riskLevel)) decision = "publish";
  else if (anyQuarantine) decision = "quarantine";
  else if (anyRevise) decision = "revise";
  else decision = "reject";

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
  const summary = report.gates.filter((g) => !g.passed).map((g) => `  ✗ ${g.name}: ${g.detail}`);
  if (summary.length) console.error(`\nFailed gates:\n${summary.join("\n")}`);
  console.error(`\nDECISION: ${report.decision.toUpperCase()} (risk ${report.riskLevel})`);
  process.exit(report.decision === "publish" ? 0 : 2);
}
