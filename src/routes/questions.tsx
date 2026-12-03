import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
import { collectionAvailable } from "@/lib/collections";
export const Route = createFileRoute("/questions")({
  head: () =>
    pageHead(
      "/questions",
      pageTitles["questions"] ?? "Health information",
      "Questions at HealthAnswerHub. Explore our independent global health publication.",
      !collectionAvailable(publishedArticles, "questions"),
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="questions" />;
}
