import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/fact-checking-policy")({
  head: () =>
    pageHead(
      "/fact-checking-policy",
      pageTitles["fact-checking-policy"] ?? "Health information",
      "Fact checking policy at HealthAnswerHub. Explore our independent global health publication.",
      false,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="fact-checking-policy" />;
}
