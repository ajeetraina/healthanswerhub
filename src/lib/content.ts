import published from "../generated/published-articles.json";
import { isPublishable, searchPublished, type Article } from "./publication";
import { collectionArticles } from "./collections";
export { isPublishable, type Article } from "./publication";
// Generated at publication validation/build time. No draft bodies enter the public browser bundle.
export const publishedArticles = (published as Article[]).filter(isPublishable);
// The search filter's categories are the site's *sections* (conditions, symptoms,
// tests, treatments, questions, blog), not an article's `category` field (diabetes,
// heart-health, …). Scope by the same section taxonomy the rest of the site uses so
// the filter matches real content instead of silently returning nothing.
export function searchContent(query: string, category = "all") {
  const scoped =
    category === "all" ? publishedArticles : collectionArticles(publishedArticles, category);
  return searchPublished(scoped, query, "all");
}
