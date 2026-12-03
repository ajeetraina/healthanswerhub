import { createFileRoute } from "@tanstack/react-router";
import { Profiles } from "@/components/health/profiles";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/medical-reviewers")({
  head: () =>
    pageHead(
      "/medical-reviewers",
      pageTitles["medical-reviewers"] ?? "Health information",
      "Medical reviewers at HealthAnswerHub. Explore our independent global health publication.",
      true,
    ),
  component: Page,
});
function Page() {
  return <Profiles reviewer />;
}
