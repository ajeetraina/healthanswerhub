import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/authors")({
  head: () =>
    pageHead(
      "/authors",
      pageTitles["authors"] ?? "Health information",
      "Authors at HealthAnswerHub. Explore our independent global health publication.",
      true,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="authors" />;
}
