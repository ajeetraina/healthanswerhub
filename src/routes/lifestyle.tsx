import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/lifestyle")({
  head: () =>
    pageHead(
      "/lifestyle",
      pageTitles["lifestyle"] ?? "Health information",
      "Lifestyle at HealthAnswerHub. Explore our independent global health publication.",
      true,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="lifestyle" />;
}
