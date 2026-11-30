import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/healthcare-costs")({
  head: () =>
    pageHead(
      "/healthcare-costs",
      pageTitles["healthcare-costs"] ?? "Health information",
      "Healthcare costs at HealthAnswerHub. Explore our independent global health publication.",
      true,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="healthcare-costs" />;
}
