import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage } from "@/components/health/pages";
import { pageHead } from "@/lib/site";
export const Route = createFileRoute("/medicines")({
  head: () =>
    pageHead(
      "/medicines",
      "Medicines and treatment explainers",
      "Read published explanations of treatment options and medicine classes. Educational information, not prescribing advice.",
    ),
  component: Page,
});
function Page() {
  return <GeneralPage section="medicines" />;
}
