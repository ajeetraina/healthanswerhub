import { createFileRoute, notFound } from "@tanstack/react-router";
import { GeneralPage, ArticlePage } from "@/components/health/pages";
import { pageHead } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
import { conditionTitles, collectionAvailable } from "@/lib/collections";
export const Route = createFileRoute("/conditions_/$condition")({
  head: ({ params, loaderData }) =>
    pageHead(
      "/conditions/" + params.condition,
      conditionTitles[params.condition] ?? params.condition.split("-").join(" "),
      `Explore published ${conditionTitles[params.condition] ?? params.condition.replaceAll("-", " ")} guides, symptoms, tests and common questions.`,
      !collectionAvailable(publishedArticles, "conditions", params.condition),
    ),
  component: Page,
});
function Page() {
  const params = Route.useParams();
  return <GeneralPage section="conditions" detail={params.condition} />;
}
