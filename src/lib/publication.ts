export type Article = {
  title: string;
  slug: string;
  description: string;
  category: string;
  status: "draft" | "pending-review" | "published" | "archived";
  author: string;
  publishedDate: string;
  updatedDate: string;
  featuredImage: string;
  featuredImageAlt: string;
  references: { title: string; url: string; date: string }[];
  sponsored: boolean;
  sponsorName: string;
  disclosure: string;
  medicalReviewer: string;
  reviewedDate: string;
  language: string;
  country: string;
  readingTime: number;
  tags: string[];
  relatedArticles: string[];
  seoTitle: string;
  seoDescription: string;
  canonicalUrl: string;
  subcategory: string;
  body: string;
  /** Social posts that inspired the article, shown with the platform's official embed. */
  sourcePosts?: SourcePost[];
  /** Optional companion video, shown with the platform's privacy-friendly embed. */
  video?: ArticleVideo;
};

export type ArticleVideo = {
  platform: "youtube";
  /** 11-char YouTube video id (from watch?v=<id>). */
  videoId: string;
  /** Human title shown as the embed's accessible name and caption. */
  title: string;
};

/** Only a well-formed YouTube id is embedded (via youtube-nocookie), so the
 * iframe src can't be pointed elsewhere. Returns null for anything else. */
export function youtubeEmbedUrl(video: ArticleVideo): string | null {
  if (video.platform !== "youtube" || !/^[A-Za-z0-9_-]{11}$/.test(video.videoId)) return null;
  return `https://www.youtube-nocookie.com/embed/${video.videoId}`;
}

export type SourcePost = {
  platform: "linkedin";
  author: string;
  /** Public post URL with tracking parameters removed. */
  url: string;
  /** LinkedIn share id, e.g. "7538274185148731393" (from urn:li:share:<id>). */
  shareId: string;
  /** Embed height in px so the whole post, including its image, shows without inner scrolling. */
  height?: number;
  /**
   * Full post height in px at 770px wide. LinkedIn crops the image to 400px on embeds
   * narrower than 768px, so when this is set the embed is laid out at 770px and scaled
   * down to fit the article column on wider screens.
   */
  wideHeight?: number;
};

/** Wide embed height, or null when the post has not been measured. */
export function sourcePostWideHeight(post: SourcePost): number | null {
  if (!post.wideHeight) return null;
  return Math.min(3200, Math.max(300, Math.round(post.wideHeight)));
}

export function sourcePostHeight(post: SourcePost): number {
  const h = post.height ?? 640;
  return Math.min(2400, Math.max(300, Math.round(h)));
}

/** Only numeric LinkedIn share ids are embedded, so the iframe src can't be pointed elsewhere. */
export function linkedinEmbedUrl(post: SourcePost): string | null {
  if (post.platform !== "linkedin" || !/^\d{10,25}$/.test(post.shareId)) return null;
  return `https://www.linkedin.com/embed/feed/update/urn:li:share:${post.shareId}`;
}
export function isPublishable(article: Article) {
  return (
    article.status === "published" &&
    Boolean(
      article.title.trim() &&
      article.slug &&
      article.description.trim() &&
      article.body.trim() &&
      article.author.trim() &&
      article.featuredImage &&
      article.featuredImageAlt &&
      /^\d{4}-\d{2}-\d{2}$/.test(article.publishedDate) &&
      article.canonicalUrl === `https://healthanswerhub.com/blog/${article.slug}/` &&
      article.references.length &&
      article.references.every((r) => r.title && r.url.startsWith("https://") && r.date) &&
      (!article.medicalReviewer || article.reviewedDate) &&
      (!article.sponsored || (article.sponsorName && article.disclosure)),
    )
  );
}
export function normalizeSearch(text: string) {
  return text
    .toLowerCase()
    .replaceAll("hypertension", "high blood pressure")
    .replaceAll("blood glucose", "blood sugar")
    .replaceAll("nafld", "fatty liver")
    .replaceAll("masld", "fatty liver")
    .replaceAll("pcod", "pcos");
}
export function searchPublished(records: Article[], query: string, category = "all") {
  const tokens = normalizeSearch(query).trim().split(/\s+/).filter(Boolean);
  const articles = records
    .filter(isPublishable)
    .filter((a) => category === "all" || a.category === category);
  if (!tokens.length) return articles;
  return articles
    .map((article) => ({
      article,
      score: tokens.reduce(
        (score, token) =>
          score +
          (normalizeSearch(article.title).includes(token) ? 3 : 0) +
          (normalizeSearch(
            `${article.description} ${article.tags.join(" ")} ${article.body}`,
          ).includes(token)
            ? 1
            : 0),
        0,
      ),
    }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.article);
}
