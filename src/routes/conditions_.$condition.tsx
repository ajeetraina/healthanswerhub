import { createFileRoute, notFound } from "@tanstack/react-router";
import { GeneralPage } from "@/components/health/pages";
import { pageHead } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
import { conditionTitles, collectionAvailable } from "@/lib/collections";
import { conditionDiet } from "@/lib/condition-diet";
export const Route = createFileRoute("/conditions_/$condition")({
  loader: ({ params }) => {
    const known =
      Boolean(conditionDiet[params.condition]) ||
      Boolean(conditionTitles[params.condition]) ||
      collectionAvailable(publishedArticles, "conditions", params.condition);
    if (!known) throw notFound();
    return null;
  },
  head: ({ params }) => {
    const title = conditionTitles[params.condition] ?? params.condition.split("-").join(" ");
    const diet = conditionDiet[params.condition];
    const hasArticles = collectionAvailable(publishedArticles, "conditions", params.condition);
    const description = diet
      ? `${diet.intro} Foods to eat and limit for ${title}, plus related guides and common questions.`
      : `Explore published ${title.toLowerCase()} guides, symptoms, tests and common questions.`;
    // Index the page when it has genuine content: published articles or diet guidance.
    return pageHead(
      "/conditions/" + params.condition,
      title,
      description,
      !hasArticles && !diet,
    );
  },
  component: Page,
});
function Page() {
  const params = Route.useParams();
  return <GeneralPage section="conditions" detail={params.condition} />;
}
