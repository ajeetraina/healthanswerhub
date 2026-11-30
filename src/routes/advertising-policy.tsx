import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/advertising-policy")({
  head: () =>
    pageHead(
      "/advertising-policy",
      pageTitles["advertising-policy"] ?? "Health information",
      "Advertising policy at HealthAnswerHub. Explore our independent global health publication.",
      false,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="advertising-policy" />;
}
