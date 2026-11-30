import { createFileRoute, notFound } from "@tanstack/react-router";
import { GeneralPage, ArticlePage } from "@/components/health/pages";
import { pageHead } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
export const Route = createFileRoute("/medical-reviewers_/$slug")({
  head: ({ params, loaderData }) =>
    pageHead(
      "/medical-reviewers/" + params.slug,
      params.slug.split("-").join(" "),
      "Educational information from HealthAnswerHub. Published content requires editorial approval.",
      true,
    ),
  component: Page,
});
function Page() {
  const params = Route.useParams();
  return <GeneralPage section="medical-reviewers" detail={params.slug} />;
}
