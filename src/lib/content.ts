import published from "../generated/published-articles.json";
import { isPublishable, searchPublished, type Article } from "./publication";
export { isPublishable, type Article } from "./publication";
// Generated at publication validation/build time. No draft bodies enter the public browser bundle.
export const publishedArticles = (published as Article[]).filter(isPublishable);
export function searchContent(query: string, category = "all") {
  return searchPublished(publishedArticles, query, category);
}
