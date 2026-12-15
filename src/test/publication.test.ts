import { describe, it, expect } from "vitest";
import drafts from "../../content/editorial-drafts.json";
import { isPublishable, linkedinEmbedUrl, searchPublished, type Article } from "@/lib/publication";
const sample: Article = {
  title: "High blood pressure",
  slug: "high-blood-pressure",
  description: "Educational blood pressure overview",
  category: "conditions",
  status: "published",
  author: "Test-only author",
  publishedDate: "2026-11-30",
  updatedDate: "2026-11-30",
  featuredImage: "/test-only.jpg",
  featuredImageAlt: "Test fixture",
  references: [
    { title: "Test-only source", url: "https://example.org/source", date: "2026-11-30" },
  ],
  sponsored: false,
  sponsorName: "",
  disclosure: "",
  medicalReviewer: "",
  reviewedDate: "",
  language: "en",
  country: "global",
  readingTime: 3,
  tags: ["hypertension"],
  relatedArticles: [],
  seoTitle: "High blood pressure",
  seoDescription: "Educational overview",
  canonicalUrl: "https://healthanswerhub.com/blog/high-blood-pressure/",
  subcategory: "",
  body: "A test fixture, not public medical content.",
};
describe("Editorial publication safeguards", () => {
  it("keeps unique editorial records without publishing drafts", () => {
    expect(new Set(drafts.map((a) => a.slug)).size).toBe(drafts.length);
    const unpublished = (drafts as Article[]).filter((a) => a.status !== "published");
    expect(unpublished.length).toBeGreaterThan(0);
    expect(unpublished.filter(isPublishable)).toEqual([]);
  });
  it("excludes drafts from public search", () => {
    expect(searchPublished([{ ...sample, status: "draft" }], "blood pressure")).toEqual([]);
  });
  it("excludes pending review articles from publication", () => {
    expect(isPublishable({ ...sample, status: "pending-review" })).toBe(false);
  });
  it("excludes archived articles from publication", () => {
    expect(isPublishable({ ...sample, status: "archived" })).toBe(false);
  });
  it("requires complete evidence before publishing", () => {
    expect(isPublishable({ ...sample, references: [] })).toBe(false);
    expect(isPublishable(sample)).toBe(true);
  });
  it("requires a disclosure and sponsor for sponsored content", () => {
    expect(isPublishable({ ...sample, sponsored: true })).toBe(false);
    expect(
      isPublishable({
        ...sample,
        sponsored: true,
        sponsorName: "Test sponsor",
        disclosure: "Test sponsored disclosure",
      }),
    ).toBe(true);
  });
  it("requires a review date when a reviewer is assigned", () => {
    expect(isPublishable({ ...sample, medicalReviewer: "Test reviewer" })).toBe(false);
    expect(
      isPublishable({ ...sample, medicalReviewer: "Test reviewer", reviewedDate: "2026-11-30" }),
    ).toBe(true);
  });
  it("matches hypertension and high blood pressure synonyms", () => {
    expect(searchPublished([sample], "hypertension").map((a) => a.slug)).toEqual([
      "high-blood-pressure",
    ]);
  });
  it("respects search category filters", () => {
    expect(searchPublished([sample], "blood pressure", "tests")).toEqual([]);
  });
  it("requires an image and alt text", () => {
    expect(isPublishable({ ...sample, featuredImage: "" })).toBe(false);
    expect(isPublishable({ ...sample, featuredImageAlt: "" })).toBe(false);
  });
});

describe("linkedinEmbedUrl", () => {
  it("builds the official embed URL from a numeric share id", () => {
    expect(
      linkedinEmbedUrl({
        platform: "linkedin",
        author: "A",
        url: "https://www.linkedin.com/posts/x",
        shareId: "7538274185148731393",
      }),
    ).toBe("https://www.linkedin.com/embed/feed/update/urn:li:share:7538274185148731393");
  });
  it("refuses anything that is not a numeric share id", () => {
    expect(
      linkedinEmbedUrl({
        platform: "linkedin",
        author: "A",
        url: "https://www.linkedin.com/posts/x",
        shareId: "123/../../evil",
      }),
    ).toBeNull();
  });
});
