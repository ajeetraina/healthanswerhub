import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/mental-health")({
  head: () =>
    pageHead(
      "/mental-health",
      pageTitles["mental-health"] ?? "Health information",
      "Mental health at HealthAnswerHub. Explore our independent global health publication.",
      true,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="mental-health" />;
}
