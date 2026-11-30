import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/write-for-us")({
  head: () =>
    pageHead(
      "/write-for-us",
      pageTitles["write-for-us"] ?? "Health information",
      "Write for us at HealthAnswerHub. Explore our independent global health publication.",
      false,
    ),
  component: Page,
});
function Page() {
  return <InquiryPage />;
}
