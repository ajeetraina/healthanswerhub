import { describe, expect, it } from "vitest";
import { pageTitle } from "@/lib/site";
import { publishedArticles } from "@/lib/content";

describe("page titles", () => {
  it("adds the brand when it fits and drops it when it does not", () => {
    expect(pageTitle("Blog")).toBe("Blog | HealthAnswerHub");
    const long = "Recommended Daily Sodium and Salt Intake: WHO Limits";
    expect(pageTitle(long)).toBe(long);
  });
  it("keeps every published article within search result limits", () => {
    for (const a of publishedArticles) {
      expect(pageTitle(a.seoTitle || a.title).length, a.slug).toBeLessThanOrEqual(60);
      expect((a.seoDescription || a.description).length, a.slug).toBeLessThanOrEqual(160);
    }
  });
});
