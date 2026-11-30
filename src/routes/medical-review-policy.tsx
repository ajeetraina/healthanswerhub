import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/medical-review-policy")({
  head: () =>
    pageHead(
      "/medical-review-policy",
      pageTitles["medical-review-policy"] ?? "Health information",
      "Medical review policy at HealthAnswerHub. Explore our independent global health publication.",
      false,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="medical-review-policy" />;
}
