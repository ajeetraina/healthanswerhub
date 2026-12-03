import { createFileRoute } from "@tanstack/react-router";
import { BlogPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
import { collectionAvailable } from "@/lib/collections";
export const Route = createFileRoute("/blog")({
  head: () =>
    pageHead(
      "/blog",
      pageTitles["blog"] ?? "Health information",
      "Evidence-based health articles and guides from HealthAnswerHub — conditions, symptoms, medical tests, nutrition and healthy living, explained clearly.",
      !collectionAvailable(publishedArticles, "blog"),
    ),
  component: Page,
});
function Page() {
  return <BlogPage />;
}
