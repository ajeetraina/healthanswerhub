import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/treatments")({
  head: () =>
    pageHead(
      "/treatments",
      pageTitles["treatments"] ?? "Health information",
      "Treatments at HealthAnswerHub. Explore our independent global health publication.",
      true,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="treatments" />;
}
