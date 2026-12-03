import { createFileRoute, notFound } from "@tanstack/react-router";
import { ToolPage } from "@/components/health/tools";
import { toolDefinitions } from "@/lib/health-tools";
import { pageHead } from "@/lib/site";
export const Route = createFileRoute("/tools_/$tool")({
  loader: ({ params }) => {
    const tool = toolDefinitions.find((t) => t.slug === params.tool);
    if (!tool) throw notFound();
    return tool;
  },
  head: ({ params, loaderData }) =>
    pageHead(
      `/tools/${params.tool}`,
      loaderData?.title ?? "Tool unavailable",
      loaderData?.description ?? "This health tool is unavailable.",
      !loaderData,
    ),
  component: Page,
});
function Page() {
  const tool = Route.useLoaderData();
  return <ToolPage slug={tool.slug} />;
}
