import { createFileRoute } from "@tanstack/react-router";
import { ToolsLibrary } from "@/components/health/tools";
import { pageHead } from "@/lib/site";
export const Route = createFileRoute("/tools")({
  head: () =>
    pageHead(
      "/tools",
      "Health calculators and reference tools",
      "Explore BMI, HbA1c, blood glucose, blood pressure and glycemic index tools with sourced methods and clear limitations.",
    ),
  component: ToolsLibrary,
});
