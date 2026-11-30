import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/childrens-health")({
  head: () =>
    pageHead(
      "/childrens-health",
      pageTitles["childrens-health"] ?? "Health information",
      "Childrens health at HealthAnswerHub. Explore our independent global health publication.",
      true,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="childrens-health" />;
}
