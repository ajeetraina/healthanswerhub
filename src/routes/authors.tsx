import { createFileRoute } from "@tanstack/react-router";
import { Profiles } from "@/components/health/profiles";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/authors")({
  head: () =>
    pageHead(
      "/authors",
      pageTitles["authors"] ?? "Health information",
      "Authors at HealthAnswerHub. Explore our independent global health publication.",
      false,
    ),
  component: Page,
});
function Page() {
  return <Profiles />;
}
