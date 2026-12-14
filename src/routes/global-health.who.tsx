import { createFileRoute } from "@tanstack/react-router";
import { WhoHubPage } from "@/components/health/who-hub";
import { pageHead } from "@/lib/site";
export const Route = createFileRoute("/global-health/who")({
  head: () =>
    pageHead(
      "/global-health/who",
      "WHO Guidelines and Updates, Explained",
      "Plain-English guides to World Health Organization recommendations on sugar, salt, BMI and physical activity, plus checked summaries of the latest WHO announcements.",
    ),
  component: Page,
});
function Page() {
  return <WhoHubPage />;
}
