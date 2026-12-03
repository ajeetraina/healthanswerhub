import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage, InquiryPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
import { collectionAvailable } from "@/lib/collections";
export const Route = createFileRoute("/nutrition")({
  head: () =>
    pageHead(
      "/nutrition",
      pageTitles["nutrition"] ?? "Health information",
      "Nutrition at HealthAnswerHub. Explore our independent global health publication.",
      !collectionAvailable(publishedArticles, "nutrition"),
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="nutrition" />;
}
