import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/nutrition")({
  head: () =>
    pageHead(
      "/nutrition",
      pageTitles["nutrition"] ?? "Health information",
      "Nutrition at HealthAnswerHub. Explore our independent global health publication.",
      true,
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="nutrition" />;
}
