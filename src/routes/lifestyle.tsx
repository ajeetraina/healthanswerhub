import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
import { collectionAvailable } from "@/lib/collections";
export const Route = createFileRoute("/lifestyle")({
  head: () =>
    pageHead(
      "/lifestyle",
      pageTitles["lifestyle"] ?? "Health information",
      "Lifestyle at HealthAnswerHub. Explore our independent global health publication.",
      !collectionAvailable(publishedArticles, "lifestyle"),
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="lifestyle" />;
}
