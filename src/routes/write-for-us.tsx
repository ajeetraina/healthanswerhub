import { createFileRoute } from "@tanstack/react-router";
import { WriteForUsPage } from "@/components/health/pages";
import { pageHead, pageTitles } from "@/lib/site";
export const Route = createFileRoute("/write-for-us")({
  head: () =>
    pageHead(
      "/write-for-us",
      pageTitles["write-for-us"] ?? "Health information",
      "Write for HealthAnswerHub — contribute clear, evidence-based health articles to an independent global publication. Pitch your idea today.",
      false,
    ),
  component: Page,
});
function Page() {
  return <WriteForUsPage />;
}
