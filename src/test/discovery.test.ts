import { describe, expect, it } from "vitest";
import { publicPaths, published, records } from "../../scripts/public-content";
import { collectionAvailable, questions, reports } from "@/lib/collections";
import { articleOutline, keyTakeaways } from "@/lib/article-outline";
import { verifiedReview } from "@/lib/contributors";
import browserArticles from "@/generated/published-articles.json";
describe("Published discovery integrity", () => {
  it("sends only current validated published articles to the browser", () => {
    expect(browserArticles.map((a) => a.slug)).toEqual(published.map((a) => a.slug));
    expect(browserArticles.every((a) => a.status === "published" && a.body.length > 0)).toBe(true);
    for (const article of records.filter((a) => a.status !== "published")) {
      expect(browserArticles.some((a) => a.slug === article.slug)).toBe(false);
    }
  });
  it("enumerates every published article and no unpublished article", () => {
    for (const article of published) expect(publicPaths).toContain(`/blog/${article.slug}/`);
    for (const article of records.filter((a) => a.status !== "published"))
      expect(publicPaths).not.toContain(`/blog/${article.slug}/`);
  });
  it("excludes internal search and unfinished destinations", () => {
    for (const path of [
      "/search/",
      "/news/",
      "/countries/",
      "/medical-reviewers/",
      "/conditions/cancer/",
    ])
      expect(publicPaths).not.toContain(path);
    expect(collectionAvailable(published, "conditions", "cancer")).toBe(false);
  });
  it("includes the twelve medical report explanations and only canonical paths", () => {
    expect(reports.map((r) => r.slug)).toEqual([
      "hba1c",
      "complete-blood-count",
      "lipid-profile",
      "liver-function-test",
      "kidney-function-test",
      "thyroid-profile",
      "fasting-blood-sugar",
      "vitamin-d-test",
      "vitamin-b12-test",
      "ferritin-test",
      "urine-test",
      "chest-x-ray",
    ]);
    for (const report of reports) expect(publicPaths).toContain(`/tests/${report.slug}/`);
    expect(new Set(publicPaths).size).toBe(publicPaths.length);
  });
  it("links each configured health question to published content", () => {
    for (const question of questions)
      expect(published.some((a) => a.slug === question.slug)).toBe(true);
  });
  it("requires a verified reviewer, not simply a reviewer name and date", () => {
    const article = published[0];
    if (!article) throw new Error("Missing publication fixture");
    expect(
      verifiedReview({
        ...article,
        medicalReviewer: "Unverified fixture",
        reviewedDate: "2026-12-03",
      }),
    ).toBeUndefined();
  });
  it("creates unique anchors for all second- and third-level Markdown headings", () => {
    expect(articleOutline("## Result\n\n### **Detail**\n\n## Result").map((h) => h.id)).toEqual([
      "result",
      "detail",
      "result-1",
    ]);
  });
  it("preserves existing takeaway sections and excerpts only existing prose", () => {
    expect(keyTakeaways("Intro.\n\n## Key takeaways\n- One\n- Two\n\n## Next\nOther")).toBe(
      "- One\n- Two",
    );
    expect(keyTakeaways("First sentence. Second sentence.")).toBe(
      "- First sentence.\n- Second sentence.",
    );
  });
});
