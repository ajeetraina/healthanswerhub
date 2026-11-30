import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/womens-health")({
  head: () =>
    pageHead(
      "/womens-health",
      pageTitles["womens-health"] ?? "Health information",
      "Womens health at HealthAnswerHub. Explore our independent global health publication.",
      true,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="womens-health" />;
}
