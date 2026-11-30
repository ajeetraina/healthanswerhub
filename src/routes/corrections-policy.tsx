import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/corrections-policy")({
  head: () =>
    pageHead(
      "/corrections-policy",
      pageTitles["corrections-policy"] ?? "Health information",
      "Corrections policy at HealthAnswerHub. Explore our independent global health publication.",
      false,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="corrections-policy" />;
}
