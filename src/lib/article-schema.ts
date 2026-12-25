import type { Contributor } from "./contributors";
import type { Article } from "./publication";
import { site } from "./site";

const PUBLISHER = {
  "@type": "Organization",
  "@id": `${site.origin}/#organization`,
  name: site.name,
  url: site.origin,
};

const absolute = (path: string) => (path.startsWith("http") ? path : `${site.origin}${path}`);

/**
 * Author node. Only a byline found in the contributor registry is linked to a
 * profile; a registered Person additionally lists its verified qualifications.
 * Any other byline is attributed to the publication itself, so the schema never
 * presents an unverified name as a credentialed person.
 */
export function authorSchema(article: Article, registry: Contributor[]) {
  const c = registry.find((x) => x.name === article.author);
  if (!c) return PUBLISHER;
  return {
    "@type": c.kind,
    name: c.name,
    url: `${site.origin}/authors/${c.slug}/`,
    ...(c.kind === "Person" && c.verified && c.qualifications.length
      ? {
          hasCredential: c.qualifications.map((q) => ({
            "@type": "EducationalOccupationalCredential",
            name: q,
          })),
        }
      : {}),
  };
}

/** Reviewer node — only for a verified, registered medical reviewer with a documented review date. */
export function reviewerSchema(reviewer: Contributor | undefined) {
  if (!reviewer) return undefined;
  return {
    "@type": "Person",
    name: reviewer.name,
    url: `${site.origin}/medical-reviewers/${reviewer.slug}/`,
    ...(reviewer.qualifications.length
      ? {
          hasCredential: reviewer.qualifications.map((q) => ({
            "@type": "EducationalOccupationalCredential",
            name: q,
          })),
        }
      : {}),
  };
}

/**
 * JSON-LD for an article page: BreadcrumbList, Article and MedicalWebPage.
 * Every value comes from the published article record; `reviewedBy` and
 * `lastReviewed` appear only when `reviewer` (from verifiedReview) is set.
 */
export function articleSchemas(
  article: Article,
  registry: Contributor[],
  reviewer: Contributor | undefined,
) {
  const url = article.canonicalUrl;
  const image = absolute(article.featuredImage);
  const modified = article.updatedDate || article.publishedDate;
  const reviewedBy = reviewerSchema(reviewer);
  const review =
    reviewedBy && article.reviewedDate ? { reviewedBy, lastReviewed: article.reviewedDate } : {};
  return [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${site.origin}/` },
        { "@type": "ListItem", position: 2, name: "Articles", item: `${site.origin}/blog/` },
        { "@type": "ListItem", position: 3, name: article.title, item: url },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "Article",
      "@id": `${url}#article`,
      headline: article.title,
      description: article.description,
      image,
      ...(article.tags.length ? { keywords: article.tags.join(", ") } : {}),
      datePublished: article.publishedDate,
      dateModified: modified,
      inLanguage: article.language,
      mainEntityOfPage: { "@id": url },
      author: authorSchema(article, registry),
      publisher: PUBLISHER,
      ...review,
    },
    {
      "@context": "https://schema.org",
      "@type": "MedicalWebPage",
      "@id": url,
      url,
      name: article.title,
      description: article.description,
      inLanguage: article.language,
      datePublished: article.publishedDate,
      dateModified: modified,
      primaryImageOfPage: { "@type": "ImageObject", url: image },
      isPartOf: { "@type": "WebSite", "@id": `${site.origin}/#website`, url: site.origin },
      publisher: PUBLISHER,
      mainEntity: { "@id": `${url}#article` },
      ...(article.references.length
        ? {
            citation: article.references.map((r) => ({
              "@type": "CreativeWork",
              name: r.title,
              url: r.url,
            })),
          }
        : {}),
      ...review,
    },
  ];
}
