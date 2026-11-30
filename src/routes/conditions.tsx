import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/conditions")({
  head: () =>
    pageHead(
      "/conditions",
      pageTitles["conditions"] ?? "Health information",
      "Conditions at HealthAnswerHub. Explore our independent global health publication.",
      true,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="conditions" />;
}
