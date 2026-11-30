import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/medical-reviewers")({
  head: () =>
    pageHead(
      "/medical-reviewers",
      pageTitles["medical-reviewers"] ?? "Health information",
      "Medical reviewers at HealthAnswerHub. Explore our independent global health publication.",
      true,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="medical-reviewers" />;
}
