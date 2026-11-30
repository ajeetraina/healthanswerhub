import { createFileRoute, notFound } from "@tanstack/react-router";
import { GeneralPage, ArticlePage } from "@/components/health/pages";
import { pageHead } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
export const Route = createFileRoute("/blog_/$slug")({
  loader: ({ params }) => {
    const article = publishedArticles.find((a) => a.slug === params.slug);
    if (!article) throw notFound();
    return article;
  },
  head: ({ params, loaderData }) => {
    const head = pageHead(
      "/blog/" + params.slug,
      loaderData?.seoTitle || loaderData?.title || "Article unavailable",
      loaderData?.seoDescription || loaderData?.description || "This article is unavailable.",
      !loaderData,
    );
    if (!loaderData) return head;
    const article = loaderData;
    const imageMeta = article.featuredImage.startsWith("https://")
      ? [
          { property: "og:image", content: article.featuredImage },
          { name: "twitter:image", content: article.featuredImage },
        ]
      : [];
    return {
      ...head,
      meta: [
        ...head.meta.filter((meta) => !("property" in meta && meta.property === "og:type")),
        { property: "og:type", content: "article" },
        ...imageMeta,
      ],
      scripts: [
        ...head.scripts,
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: article.title,
            description: article.description,
            datePublished: article.publishedDate,
            dateModified: article.updatedDate || article.publishedDate,
            inLanguage: article.language,
            mainEntityOfPage: article.canonicalUrl,
          }),
        },
      ],
    };
  },
  component: Page,
});
function Page() {
  const params = Route.useParams();
  return <ArticlePage slug={params.slug} />;
}
