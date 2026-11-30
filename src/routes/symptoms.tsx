import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/symptoms")({
  head: () =>
    pageHead(
      "/symptoms",
      pageTitles["symptoms"] ?? "Health information",
      "Symptoms at HealthAnswerHub. Explore our independent global health publication.",
      true,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="symptoms" />;
}
