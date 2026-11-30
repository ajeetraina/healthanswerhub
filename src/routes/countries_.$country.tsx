import { createFileRoute, notFound } from "@tanstack/react-router";
import { GeneralPage, ArticlePage } from "@/components/health/pages";
import { pageHead } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
export const Route = createFileRoute("/countries_/$country")({
  head: ({ params, loaderData }) =>
    pageHead(
      "/countries/" + params.country,
      params.country.split("-").join(" "),
      "Educational information from HealthAnswerHub. Published content requires editorial approval.",
      true,
    ),
  component: Page,
});
function Page() {
  const params = Route.useParams();
  return <GeneralPage section="countries" detail={params.country} />;
}
