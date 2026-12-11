/**
 * Article authoring pipeline for the 2–3-posts/day workflow.
 *
 *   bun scripts/new-article.ts new  --title "..." --category diabetes [flags]
 *   bun scripts/new-article.ts check <slug>
 *   bun scripts/new-article.ts check            # every draft
 *
 * `new` appends a fully-structured DRAFT record to content/editorial-drafts.json,
 * writes a content/blog/<slug>.md skeleton with the visual blocks the article
 * template expects (comparison table, inline diagram figure, FAQ, when-to-seek),
 * and drops a branded SVG diagram placeholder so the post renders a visual
 * immediately. Nothing is published: the author fills the body + references +
 * featured image, then flips `status` to "published". `check` reports exactly
 * what each draft still needs to pass publication validation.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { isPublishable, type Article } from "../src/lib/publication";

const DRAFTS = "content/editorial-drafts.json";
const ORIGIN = "https://healthanswerhub.com";

// Category vocabulary mirrors conditionTitles in src/lib/collections.ts plus the
// editorial sections. Unknown values are allowed but warned about.
const CATEGORIES = new Set([
  "liver-health",
  "diabetes",
  "heart-health",
  "pcos",
  "womens-health",
  "metabolic-health",
  "hypertension",
  "kidney-health",
  "thyroid-health",
  "iron-deficiency-anaemia",
  "vitamin-d-deficiency",
  "vitamin-b12-deficiency",
  "nutrition",
  "mental-health",
]);

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function parseFlags(argv: string[]) {
  const flags: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg?.startsWith("--")) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = "true";
      }
    }
  }
  return flags;
}

const today = () => new Date().toISOString().slice(0, 10);

function loadDrafts(): Article[] {
  return JSON.parse(readFileSync(DRAFTS, "utf8")) as Article[];
}

function withBody(a: Article): Article {
  const path = `content/blog/${a.slug}.md`;
  return { ...a, body: existsSync(path) ? readFileSync(path, "utf8") : a.body };
}

/** The structural fields isPublishable() checks, as a readable checklist. */
function readiness(a: Article): string[] {
  const missing: string[] = [];
  if (!a.title.trim()) missing.push("title");
  if (!a.description.trim()) missing.push("description");
  if (!a.body.trim() || a.body.includes("<!-- TODO")) missing.push("body (still has TODO markers)");
  if (!a.author.trim()) missing.push("author");
  if (!a.featuredImage) missing.push("featuredImage");
  else if (!existsSync(`public${a.featuredImage}`))
    missing.push(`featuredImage file (public${a.featuredImage} not found)`);
  if (!a.featuredImageAlt) missing.push("featuredImageAlt");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a.publishedDate)) missing.push("publishedDate (YYYY-MM-DD)");
  if (a.canonicalUrl !== `${ORIGIN}/blog/${a.slug}/`) missing.push("canonicalUrl mismatch");
  if (!a.references.length) missing.push("references (need ≥1 authoritative source)");
  else if (!a.references.every((r) => r.title && r.url.startsWith("https://") && r.date))
    missing.push("references (each needs title + https url + date)");
  if (a.medicalReviewer && !a.reviewedDate) missing.push("reviewedDate (reviewer set)");
  if (a.sponsored && !(a.sponsorName && a.disclosure))
    missing.push("sponsorName + disclosure (sponsored)");
  return missing;
}

function skeleton(title: string, category: string, slug: string): string {
  const topic = title.replace(/[:–—-].*$/, "").trim();
  const nice = category.replaceAll("-", " ");
  return `${topic} affects millions of people, yet the basics are often explained poorly. <!-- TODO: open with a 2–3 sentence direct answer to the question in the title. This paragraph becomes the "At a glance" summary and the AI-search answer, so make it a clear, standalone definition. -->

## What ${topic.toLowerCase()} is

<!-- TODO: plain-language definition. 1–2 short paragraphs. -->

## Key facts at a glance

<!-- A comparison/summary table renders as a responsive, scrollable card. Keep it to 2–4 columns. -->

| Measure | Typical range | What it means |
| --- | --- | --- |
| <!-- TODO --> | <!-- TODO --> | <!-- TODO --> |
| <!-- TODO --> | <!-- TODO --> | <!-- TODO --> |

## How it works

<!-- A markdown image in the body renders as a captioned, lazy-loaded figure (CLS-safe).
     A starter SVG was generated at the path below — replace it with a real diagram when ready. -->

![Diagram explaining ${topic.toLowerCase()} — replace with an accurate illustration](/images/diagrams/${slug}.svg)

<!-- TODO: step-by-step explanation that matches the diagram. -->

## Common symptoms and signs

<!-- TODO: bullet list. -->

## Risk factors

<!-- TODO: bullet list. -->

## Prevention and management

<!-- TODO: evidence-based, non-prescriptive guidance. Cite sources inline where you state a specific claim. -->

## When to see a doctor

<!-- TODO: clear red-flag guidance. Never diagnose from a single result or symptom. -->

## Frequently asked questions

### <!-- TODO: question 1 as a heading -->

<!-- TODO: direct answer. -->

### <!-- TODO: question 2 as a heading -->

<!-- TODO: direct answer. -->

<!-- Reminder: this is ${nice} content. Add ≥1 authoritative reference (WHO/NHS/CDC/Mayo/NIDDK/
     Cleveland Clinic etc.) in editorial-drafts.json, add the featured image, remove every TODO
     marker, then run: bun scripts/new-article.ts check ${slug} -->
`;
}

/** Brand-coloured placeholder so the article always renders a visual. Replace later. */
function placeholderSvg(title: string): string {
  const safe = title.replace(/[<>&]/g, "").slice(0, 60);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" role="img" aria-label="${safe} — diagram placeholder">
  <rect width="1200" height="675" fill="#e6f4f1"/>
  <rect x="40" y="40" width="1120" height="595" rx="18" fill="#ffffff" stroke="#9fd3cb" stroke-width="2"/>
  <circle cx="600" cy="270" r="92" fill="none" stroke="#1f7a6f" stroke-width="10"/>
  <path d="M560 270 l28 28 l54 -66" fill="none" stroke="#1f7a6f" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="600" y="430" text-anchor="middle" font-family="system-ui, sans-serif" font-size="34" font-weight="700" fill="#16343a">${safe}</text>
  <text x="600" y="476" text-anchor="middle" font-family="system-ui, sans-serif" font-size="22" fill="#4f7a74">Diagram placeholder — replace with an accurate illustration</text>
</svg>
`;
}

function cmdNew(flags: Record<string, string>) {
  const title = flags.title?.trim();
  const category = flags.category?.trim();
  if (!title || !category) {
    console.error(
      'Usage: bun scripts/new-article.ts new --title "..." --category <slug> [--slug ..] [--author ..] [--description ..] [--tags a,b,c]',
    );
    process.exit(1);
  }
  if (!CATEGORIES.has(category))
    console.warn(
      `! Warning: "${category}" is not a known category. Known: ${[...CATEGORIES].join(", ")}`,
    );

  const slug = (flags.slug?.trim() || slugify(title)).slice(0, 90);
  const drafts = loadDrafts();
  if (drafts.some((a) => a.slug === slug)) {
    console.error(`! An article with slug "${slug}" already exists. Pick a different --slug.`);
    process.exit(1);
  }

  const tags = (flags.tags ?? category.replaceAll("-", " "))
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const description = flags.description?.trim() || title;

  const record: Article = {
    title,
    slug,
    description,
    category,
    status: "draft",
    author: flags.author?.trim() || "HealthAnswerHub Editorial Team",
    publishedDate: today(),
    updatedDate: today(),
    featuredImage: `/images/${slug}.webp`,
    featuredImageAlt: "",
    references: [],
    sponsored: false,
    sponsorName: "",
    disclosure: "",
    medicalReviewer: "",
    reviewedDate: "",
    language: "en",
    country: "global",
    readingTime: Math.max(3, Math.round(skeleton(title, category, slug).split(/\s+/).length / 200)),
    tags,
    relatedArticles: [],
    seoTitle: title,
    seoDescription: description,
    canonicalUrl: `${ORIGIN}/blog/${slug}/`,
    subcategory: "",
    body: "",
  };

  drafts.push(record);
  writeFileSync(DRAFTS, JSON.stringify(drafts, null, 2) + "\n");

  writeFileSync(`content/blog/${slug}.md`, skeleton(title, category, slug));

  mkdirSync("public/images/diagrams", { recursive: true });
  const svgPath = `public/images/diagrams/${slug}.svg`;
  if (!existsSync(svgPath)) writeFileSync(svgPath, placeholderSvg(title));

  console.log(`✓ Draft created: ${slug}\n`);
  console.log("Next steps:");
  console.log(`  1. Write the body:        content/blog/${slug}.md  (replace every <!-- TODO -->)`);
  console.log(`  2. Featured image:        add public/images/${slug}.webp  + set featuredImageAlt`);
  console.log(`  3. Diagram (optional):    replace public/images/diagrams/${slug}.svg`);
  console.log(`  4. References + metadata: edit the "${slug}" record in ${DRAFTS}`);
  console.log(`  5. Check readiness:       bun scripts/new-article.ts check ${slug}`);
  console.log(
    `  6. Publish:               set "status": "published", then bun run content:validate`,
  );
}

function cmdCheck(slugArg: string | undefined) {
  const records = loadDrafts().map(withBody);
  const targets = slugArg ? records.filter((a) => a.slug === slugArg) : records;
  if (slugArg && !targets.length) {
    console.error(`! No article with slug "${slugArg}".`);
    process.exit(1);
  }
  let ready = 0;
  for (const a of targets) {
    const missing = readiness(a);
    const publishable = isPublishable({ ...a, status: "published" });
    if (missing.length === 0 && publishable) {
      ready++;
      console.log(`✓ ${a.slug} [${a.status}] — ready to publish`);
    } else {
      console.log(`✗ ${a.slug} [${a.status}] — needs:`);
      for (const m of missing) console.log(`    - ${m}`);
    }
  }
  if (!slugArg)
    console.log(
      `\n${ready}/${targets.length} drafts are ready to publish (set status: published).`,
    );
}

const [, , cmd, ...rest] = process.argv;
if (cmd === "new") cmdNew(parseFlags(rest));
else if (cmd === "check") cmdCheck(rest[0]);
else {
  console.error("Usage:");
  console.error('  bun scripts/new-article.ts new --title "..." --category <slug> [flags]');
  console.error("  bun scripts/new-article.ts check [slug]");
  process.exit(1);
}
