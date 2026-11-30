import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/senior-health")({
  head: () =>
    pageHead(
      "/senior-health",
      pageTitles["senior-health"] ?? "Health information",
      "Senior health at HealthAnswerHub. Explore our independent global health publication.",
      true,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="senior-health" />;
}
