import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
import { collectionAvailable } from "@/lib/collections";
export const Route = createFileRoute("/symptoms")({
  head: () =>
    pageHead(
      "/symptoms",
      pageTitles["symptoms"] ?? "Health information",
      "Symptoms at HealthAnswerHub. Explore our independent global health publication.",
      !collectionAvailable(publishedArticles, "symptoms"),
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="symptoms" />;
}
