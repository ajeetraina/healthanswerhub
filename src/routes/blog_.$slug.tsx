import { createFileRoute, notFound } from "@tanstack/react-router";
import { GeneralPage, ArticlePage } from "@/components/health/pages";
import { pageHead } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
import { contributors, verifiedReview } from "@/lib/contributors";
import { faqPageSchema } from "@/lib/faq";
import { articleSchemas } from "@/lib/article-schema";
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
      loaderData?.featuredImage,
    );
    if (!loaderData) return head;
    const article = loaderData;
    const reviewer = verifiedReview(article);
    const faqSchema = faqPageSchema(article.body);
    return {
      ...head,
      meta: [
        ...head.meta.filter((meta) => !("property" in meta && meta.property === "og:type")),
        { property: "og:type", content: "article" },
      ],
      scripts: [
        ...articleSchemas(article, contributors, reviewer).map((schema) => ({
          type: "application/ld+json",
          children: JSON.stringify(schema),
        })),
        ...(faqSchema
          ? [{ type: "application/ld+json", children: JSON.stringify(faqSchema) }]
          : []),
      ],
    };
  },
  component: Page,
});
function Page() {
  const params = Route.useParams();
  return <ArticlePage slug={params.slug} />;
}
