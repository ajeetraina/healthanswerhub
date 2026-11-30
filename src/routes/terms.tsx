import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/terms")({
  head: () =>
    pageHead(
      "/terms",
      pageTitles["terms"] ?? "Health information",
      "Terms at HealthAnswerHub. Explore our independent global health publication.",
      false,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="terms" />;
}
