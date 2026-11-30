import drafts from "../../content/editorial-drafts.json";
import { isPublishable, searchPublished, type Article } from "./publication";
export { isPublishable, type Article } from "./publication";
const bodies = import.meta.glob("../../content/blog/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
});
export const editorialDrafts = (drafts as Article[]).map((article) => {
  const body = bodies[`../../content/blog/${article.slug}.md`];
  return { ...article, body: typeof body === "string" ? body : article.body };
});
export const publishedArticles = editorialDrafts.filter(isPublishable);
export function searchContent(query: string, category = "all") {
  return searchPublished(editorialDrafts, query, category);
}
