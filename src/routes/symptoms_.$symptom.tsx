import { createFileRoute, notFound } from "@tanstack/react-router";
import { GeneralPage, ArticlePage } from "@/components/health/pages";
import { pageHead } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
export const Route = createFileRoute("/symptoms_/$symptom")({
  head: ({ params, loaderData }) =>
    pageHead(
      "/symptoms/" + params.symptom,
      params.symptom.split("-").join(" "),
      "Educational information from HealthAnswerHub. Published content requires editorial approval.",
      true,
    ),
  component: Page,
});
function Page() {
  const params = Route.useParams();
  return <GeneralPage section="symptoms" detail={params.symptom} />;
}
