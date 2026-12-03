import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
import { collectionAvailable } from "@/lib/collections";
export const Route = createFileRoute("/treatments")({
  head: () =>
    pageHead(
      "/treatments",
      pageTitles["treatments"] ?? "Health information",
      "Treatments at HealthAnswerHub. Explore our independent global health publication.",
      !collectionAvailable(publishedArticles, "treatments"),
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="treatments" />;
}
