import { createFileRoute, notFound } from "@tanstack/react-router";
import { GeneralPage, ArticlePage } from "@/components/health/pages";
import { pageHead } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
import { contributors, verifiedReview } from "@/lib/contributors";
import { faqPageSchema } from "@/lib/faq";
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
    const author = contributors.find((c) => c.name === article.author);
    const reviewer = verifiedReview(article);
    const faqSchema = faqPageSchema(article.body);
    return {
      ...head,
      meta: [
        ...head.meta.filter((meta) => !("property" in meta && meta.property === "og:type")),
        { property: "og:type", content: "article" },
      ],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: "https://healthanswerhub.com/",
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "Articles",
                item: "https://healthanswerhub.com/blog/",
              },
              { "@type": "ListItem", position: 3, name: article.title, item: article.canonicalUrl },
            ],
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: article.title,
            description: article.description,
            image: article.featuredImage.startsWith("http")
              ? article.featuredImage
              : `https://healthanswerhub.com${article.featuredImage}`,
            ...(article.tags.length ? { keywords: article.tags.join(", ") } : {}),
            datePublished: article.publishedDate,
            dateModified: article.updatedDate || article.publishedDate,
            inLanguage: article.language,
            mainEntityOfPage: article.canonicalUrl,
            author: {
              "@type": author?.kind ?? "Organization",
              name: article.author,
              ...(author ? { url: `https://healthanswerhub.com/authors/${author.slug}/` } : {}),
            },
            publisher: {
              "@type": "Organization",
              name: "HealthAnswerHub",
              url: "https://healthanswerhub.com",
            },
            ...(reviewer
              ? {
                  reviewedBy: { "@type": "Person", name: reviewer.name },
                  lastReviewed: article.reviewedDate,
                }
              : {}),
          }),
        },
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
