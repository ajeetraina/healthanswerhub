import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/mens-health")({
  head: () =>
    pageHead(
      "/mens-health",
      pageTitles["mens-health"] ?? "Health information",
      "Mens health at HealthAnswerHub. Explore our independent global health publication.",
      true,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="mens-health" />;
}
