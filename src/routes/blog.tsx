import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
import { collectionAvailable } from "@/lib/collections";
export const Route = createFileRoute("/blog")({
  head: () =>
    pageHead(
      "/blog",
      pageTitles["blog"] ?? "Health information",
      "Blog at HealthAnswerHub. Explore our independent global health publication.",
      !collectionAvailable(publishedArticles, "blog"),
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="blog" />;
}
