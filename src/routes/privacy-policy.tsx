import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/privacy-policy")({
  head: () =>
    pageHead(
      "/privacy-policy",
      pageTitles["privacy-policy"] ?? "Health information",
      "Privacy policy at HealthAnswerHub. Explore our independent global health publication.",
      false,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="privacy-policy" />;
}
