import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
import { collectionAvailable } from "@/lib/collections";
export const Route = createFileRoute("/womens-health")({
  head: () =>
    pageHead(
      "/womens-health",
      pageTitles["womens-health"] ?? "Health information",
      "Womens health at HealthAnswerHub. Explore our independent global health publication.",
      !collectionAvailable(publishedArticles, "womens-health"),
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="womens-health" />;
}
