import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/contact")({
  head: () =>
    pageHead(
      "/contact",
      pageTitles["contact"] ?? "Health information",
      "Contact at HealthAnswerHub. Explore our independent global health publication.",
      false,
    ),
  component: Page,
});
function Page() {
  return <InquiryPage contact />;
}
