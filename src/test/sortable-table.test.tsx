import { fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { describe, expect, it } from "vitest";
import { ArticleTable } from "@/components/health/sortable-table";

const slug = "food-safety-in-india-state-food-safety-index";
const body = readFileSync(`content/blog/${slug}.md`, "utf8");
const lines = body.split("\n");
const start = lines.findIndex((line) => line.startsWith("| No. |"));
const table = lines.slice(start, start + 38);
const show = (markdown: string) =>
  render(
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{ table: ({ children }) => <ArticleTable>{children}</ArticleTable> }}
    >
      {markdown}
    </ReactMarkdown>,
  );
const firstState = () => screen.getAllByRole("row")[1].children[1].textContent;

describe("sortable article table", () => {
  it("sorts by score and by name", () => {
    show(table.join("\n"));
    expect(screen.getAllByRole("row")).toHaveLength(37);
    expect(firstState()).toBe("Kerala");
    const total = screen.getByRole("button", { name: /Total/ });
    fireEvent.click(total);
    expect(firstState()).toBe("Kerala");
    fireEvent.click(total);
    expect(firstState()).toBe("Lakshadweep");
    fireEvent.click(screen.getByRole("button", { name: /State/ }));
    expect(firstState()).toBe("Andaman & Nicobar Islands");
  });
  it("leaves short tables plain", () => {
    show("| A | B |\n| --- | --- |\n| 1 | 2 |");
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("State Food Safety Index data", () => {
  it("has parameter scores that add up, matching the CSV", () => {
    const rows = table.slice(2).map((l) =>
      l
        .split("|")
        .slice(1, -1)
        .map((c) => c.trim()),
    );
    expect(rows).toHaveLength(36);
    for (const [, state, total, ...parts] of rows)
      expect(
        parts.reduce((sum, n) => sum + Number(n), 0),
        state,
      ).toBeCloseTo(Number(total), 5);
    const csv = readFileSync("public/data/state-food-safety-index-2023-24.csv", "utf8")
      .trim()
      .split("\n")
      .slice(1);
    expect(csv).toEqual(rows.map((r) => r.join(",")));
  });
});
