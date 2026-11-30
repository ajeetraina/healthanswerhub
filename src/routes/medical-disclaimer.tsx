import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/medical-disclaimer")({
  head: () =>
    pageHead(
      "/medical-disclaimer",
      pageTitles["medical-disclaimer"] ?? "Health information",
      "Medical disclaimer at HealthAnswerHub. Explore our independent global health publication.",
      false,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="medical-disclaimer" />;
}
