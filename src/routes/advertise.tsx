import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/advertise")({
  head: () =>
    pageHead(
      "/advertise",
      pageTitles["advertise"] ?? "Health information",
      "Advertise at HealthAnswerHub. Explore our independent global health publication.",
      false,
    ),
  component: Page,
});
function Page() {
  return <InquiryPage advertise />;
}
