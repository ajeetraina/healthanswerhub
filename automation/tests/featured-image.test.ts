import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolveFeaturedImage } from "../scripts/featured-image";
import { PATHS } from "../scripts/policy";

const records = JSON.parse(readFileSync(PATHS.drafts, "utf8")) as {
  slug: string;
  status: string;
  featuredImage: string;
}[];
const published = records.filter((r) => r.status === "published");

describe("featured images are never repeated", () => {
  it("gives every published article its own image", () => {
    const images = published.map((r) => r.featuredImage);
    expect(images.filter((img, i) => images.indexOf(img) !== i)).toEqual([]);
  });

  it("generates a new cover instead of reusing another article's image", () => {
    const result = resolveFeaturedImage(
      {
        slug: "test-new-post",
        title: "Test new post",
        category: "heart-health",
        featuredImage: published[0]!.featuredImage,
      },
      false,
    );
    expect(result.featuredImage).toBe("/images/test-new-post.svg");
  });
});
