import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/editorial-policy")({
  head: () =>
    pageHead(
      "/editorial-policy",
      pageTitles["editorial-policy"] ?? "Health information",
      "Editorial policy at HealthAnswerHub. Explore our independent global health publication.",
      false,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="editorial-policy" />;
}
