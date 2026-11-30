import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { SearchPage } from "@/components/health/pages";
import { pageHead } from "@/lib/site";
export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
    category: typeof search["category"] === "string" ? search["category"] : "all",
  }),
  head: () =>
    pageHead(
      "/search",
      "Search health information",
      "Search approved, published articles from HealthAnswerHub.",
      true,
    ),
  component: Page,
});
function Page() {
  const { q, category } = Route.useSearch();
  const navigate = useNavigate();
  return (
    <SearchPage
      key={q}
      query={q}
      category={category}
      onFilter={(value) => {
        void navigate({ to: "/search", search: { q, category: value } });
      }}
    />
  );
}
