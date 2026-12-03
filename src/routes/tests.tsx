import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
import { collectionAvailable } from "@/lib/collections";
export const Route = createFileRoute("/tests")({
  head: () =>
    pageHead(
      "/tests",
      pageTitles["tests"] ?? "Health information",
      "Tests at HealthAnswerHub. Explore our independent global health publication.",
      !collectionAvailable(publishedArticles, "tests"),
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="tests" />;
}
