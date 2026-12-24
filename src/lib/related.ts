import type { Article } from "./publication";

/**
 * Related articles for an article page. Editor-chosen `relatedArticles` come
 * first, in their listed order. If fewer than `max` resolve to published
 * articles, the rest are filled from published articles in the same category,
 * then by number of shared tags, newest first on ties. Only published records
 * are passed in, so drafts can never be linked.
 */
export function relatedArticlesFor(article: Article, published: Article[], max = 3): Article[] {
  const others = published.filter((a) => a.slug !== article.slug);
  const chosen = article.relatedArticles
    .map((slug) => others.find((a) => a.slug === slug))
    .filter((a): a is Article => Boolean(a));
  if (chosen.length >= max) return chosen.slice(0, max);

  const tags = new Set(article.tags.map((t) => t.toLowerCase()));
  const sharedTags = (a: Article) => a.tags.filter((t) => tags.has(t.toLowerCase())).length;
  const fill = others
    .filter((a) => !chosen.includes(a))
    .map((a) => ({
      a,
      sameCategory: a.category === article.category ? 1 : 0,
      shared: sharedTags(a),
    }))
    .filter((x) => x.sameCategory || x.shared)
    .sort(
      (x, y) =>
        y.sameCategory - x.sameCategory ||
        y.shared - x.shared ||
        y.a.publishedDate.localeCompare(x.a.publishedDate) ||
        x.a.slug.localeCompare(y.a.slug),
    )
    .map((x) => x.a);
  return [...chosen, ...fill].slice(0, max);
}
