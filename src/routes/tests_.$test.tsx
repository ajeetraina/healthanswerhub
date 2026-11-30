import { createFileRoute, notFound } from "@tanstack/react-router";
import { GeneralPage, ArticlePage } from "@/components/health/pages";
import { pageHead } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
export const Route = createFileRoute("/tests_/$test")({
  head: ({ params, loaderData }) =>
    pageHead(
      "/tests/" + params.test,
      params.test.split("-").join(" "),
      "Educational information from HealthAnswerHub. Published content requires editorial approval.",
      true,
    ),
  component: Page,
});
function Page() {
  const params = Route.useParams();
  return <GeneralPage section="tests" detail={params.test} />;
}
