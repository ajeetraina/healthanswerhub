import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { articleSchemas, authorSchema } from "@/lib/article-schema";
import { contributors, verifiedReview, type Contributor } from "@/lib/contributors";
import { publishedArticles } from "@/lib/content";
import { relatedArticlesFor } from "@/lib/related";
import type { Article } from "@/lib/publication";

const base: Article = {
  title: "Test fixture article",
  slug: "test-fixture-article",
  description: "A test fixture, not public medical content.",
  category: "nutrition",
  status: "published",
  author: "HealthAnswerHub Editorial Team",
  publishedDate: "2026-12-01",
  updatedDate: "2026-12-05",
  featuredImage: "/images/test.jpg",
  featuredImageAlt: "Test fixture image",
  references: [{ title: "Test-only source", url: "https://example.org/a", date: "2026-11-30" }],
  sponsored: false,
  sponsorName: "",
  disclosure: "",
  medicalReviewer: "",
  reviewedDate: "",
  language: "en",
  country: "global",
  readingTime: 3,
  tags: ["fiber", "diet"],
  relatedArticles: [],
  seoTitle: "",
  seoDescription: "",
  canonicalUrl: "https://healthanswerhub.com/blog/test-fixture-article/",
  subcategory: "",
  body: "Test body.",
};

const reviewer: Contributor = {
  slug: "test-reviewer",
  name: "Test Reviewer",
  kind: "Person",
  bio: "Test-only reviewer.",
  qualifications: ["MBBS (test fixture)"],
  verified: true,
  medicalReviewer: true,
};

const byType = (schemas: ReturnType<typeof articleSchemas>, t: string) =>
  schemas.find((s) => s["@type"] === t) as Record<string, unknown>;

describe("article JSON-LD", () => {
  it("emits BreadcrumbList, Article and MedicalWebPage linked by @id", () => {
    const s = articleSchemas(base, contributors, undefined);
    expect(s.map((x) => x["@type"])).toEqual(["BreadcrumbList", "Article", "MedicalWebPage"]);
    const page = byType(s, "MedicalWebPage");
    expect(page["@id"]).toBe(base.canonicalUrl);
    expect(page.mainEntity).toEqual({ "@id": `${base.canonicalUrl}#article` });
    expect(byType(s, "Article").mainEntityOfPage).toEqual({ "@id": base.canonicalUrl });
    expect(page.dateModified).toBe("2026-12-05");
    expect(page.citation).toEqual([
      { "@type": "CreativeWork", name: "Test-only source", url: "https://example.org/a" },
    ]);
  });

  it("never claims a review without a verified reviewer", () => {
    const s = articleSchemas(
      { ...base, medicalReviewer: "Someone", reviewedDate: "2026-12-02" },
      contributors,
      undefined,
    );
    for (const node of s) {
      expect(node).not.toHaveProperty("reviewedBy");
      expect(node).not.toHaveProperty("lastReviewed");
    }
  });

  it("adds reviewedBy with credentials and lastReviewed for a verified reviewer", () => {
    const article = { ...base, medicalReviewer: reviewer.name, reviewedDate: "2026-12-02" };
    const page = byType(
      articleSchemas(article, [...contributors, reviewer], reviewer),
      "MedicalWebPage",
    );
    expect(page.lastReviewed).toBe("2026-12-02");
    expect(page.reviewedBy).toMatchObject({
      "@type": "Person",
      name: "Test Reviewer",
      hasCredential: [{ name: "MBBS (test fixture)" }],
    });
  });

  it("attributes unregistered bylines to the publication, not an invented person", () => {
    expect(authorSchema({ ...base, author: "Unregistered Name" }, contributors)).toMatchObject({
      "@type": "Organization",
      name: "HealthAnswerHub",
    });
  });

  it("links a registered byline to its profile and lists only verified credentials", () => {
    expect(authorSchema(base, contributors)).toMatchObject({
      "@type": "Organization",
      url: "https://healthanswerhub.com/authors/healthanswerhub-editorial-team/",
    });
    const unverified = { ...reviewer, verified: false };
    expect(authorSchema({ ...base, author: reviewer.name }, [unverified])).not.toHaveProperty(
      "hasCredential",
    );
    expect(authorSchema({ ...base, author: reviewer.name }, [reviewer])).toHaveProperty(
      "hasCredential",
    );
  });

  it("produces serialisable schemas for every published article", () => {
    for (const a of publishedArticles) {
      const s = articleSchemas(a, contributors, verifiedReview(a));
      expect(() => JSON.parse(JSON.stringify(s))).not.toThrow();
      expect(byType(s, "MedicalWebPage").name).toBe(a.title);
    }
  });
});

describe("relatedArticlesFor", () => {
  const mk = (slug: string, extra: Partial<Article> = {}): Article => ({ ...base, slug, ...extra });
  const pool = [
    mk("other-category-shared-tag", { category: "diabetes", tags: ["fiber"] }),
    mk("same-category-old", { publishedDate: "2026-01-01", tags: [] }),
    mk("same-category-new", { publishedDate: "2026-12-10", tags: [] }),
    mk("unrelated", { category: "diabetes", tags: ["insulin"] }),
    mk("editor-pick", { category: "diabetes", tags: [] }),
  ];

  it("keeps editor picks first, then same category (newest first), then shared tags", () => {
    const r = relatedArticlesFor({ ...base, relatedArticles: ["editor-pick", "missing"] }, [
      base,
      ...pool,
    ]);
    expect(r.map((a) => a.slug)).toEqual(["editor-pick", "same-category-new", "same-category-old"]);
  });

  it("never links the article itself or unrelated articles", () => {
    const r = relatedArticlesFor(base, [base, ...pool], 10);
    expect(r.map((a) => a.slug)).not.toContain(base.slug);
    expect(r.map((a) => a.slug)).not.toContain("unrelated");
  });

  it("gives every published article at least one related link when its category has peers", () => {
    for (const a of publishedArticles) {
      const peers = publishedArticles.some((b) => b.slug !== a.slug && b.category === a.category);
      if (peers) expect(relatedArticlesFor(a, publishedArticles).length).toBeGreaterThan(0);
    }
  });
});

describe("robots.txt", () => {
  const robots = readFileSync("public/robots.txt", "utf8");
  const groups = robots.split(/\n\s*\n/).filter((g) => /User-agent:/i.test(g));

  it("lists the AI crawlers explicitly with the same exclusions as *", () => {
    const star = groups.find((g) => /User-agent: \*/.test(g)) ?? "";
    const ai = groups.find((g) => /User-agent: GPTBot/.test(g)) ?? "";
    for (const bot of [
      "GPTBot",
      "OAI-SearchBot",
      "ClaudeBot",
      "PerplexityBot",
      "Google-Extended",
      "CCBot",
    ])
      expect(ai).toContain(`User-agent: ${bot}`);
    const rules = (g: string) => g.match(/^(Allow|Disallow):.*$/gm)?.sort();
    expect(rules(ai)).toEqual(rules(star));
  });

  it("keeps the sitemap line", () => {
    expect(robots).toContain("Sitemap: https://healthanswerhub.com/sitemap.xml");
  });
});
