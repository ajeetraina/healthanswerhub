import { Children, isValidElement, useState, type ReactElement, type ReactNode } from "react";

type WithChildren = ReactElement<{ children?: ReactNode }>;

/** Tables at least this long get sortable headings. Shorter ones stay plain. */
export const SORTABLE_MIN_ROWS = 20;

const elements = (node: ReactNode) =>
  Children.toArray(node).filter((child): child is WithChildren => isValidElement(child));

const textOf = (node: ReactNode): string =>
  Children.toArray(node)
    .map((child) =>
      typeof child === "string" || typeof child === "number"
        ? String(child)
        : isValidElement(child)
          ? textOf((child as WithChildren).props.children)
          : "",
    )
    .join("");

function compare(a: string, b: string) {
  const x = Number(a);
  const y = Number(b);
  return a !== "" && b !== "" && Number.isFinite(x) && Number.isFinite(y)
    ? x - y
    : a.localeCompare(b, "en");
}

/** Renders a Markdown table. The full table is in the HTML; sorting is an extra. */
export function ArticleTable({ children }: { children?: ReactNode }) {
  const [sort, setSort] = useState<{ column: number; descending: boolean } | null>(null);
  const [head, body] = elements(children);
  const rows = body ? elements(body.props.children) : [];
  if (!head || !body || rows.length < SORTABLE_MIN_ROWS)
    return (
      <div className="table-scroll">
        <table>{children}</table>
      </div>
    );

  const headings = elements(elements(head.props.children)[0]?.props.children);
  const cell = (row: WithChildren, column: number) =>
    textOf(elements(row.props.children)[column]?.props.children).trim();
  const sorted = sort
    ? [...rows].sort((a, b) => {
        const order = compare(cell(a, sort.column), cell(b, sort.column));
        return sort.descending ? -order : order;
      })
    : rows;
  const choose = (column: number) =>
    setSort((current) => {
      if (current?.column === column) return { column, descending: !current.descending };
      // Scores read best from high to low; the first two columns (number, name) from low to high.
      return { column, descending: column > 1 };
    });

  return (
    <>
      <p className="table-hint">Select a column heading to sort the table.</p>
      <div className="table-scroll table-sortable">
        <table>
          <thead>
            <tr>
              {headings.map((heading, column) => {
                const active = sort?.column === column;
                return (
                  <th
                    key={column}
                    scope="col"
                    aria-sort={active ? (sort.descending ? "descending" : "ascending") : undefined}
                  >
                    <button type="button" onClick={() => choose(column)}>
                      {heading.props.children}
                      <span aria-hidden="true">{active ? (sort.descending ? "↓" : "↑") : "↕"}</span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>{sorted}</tbody>
        </table>
      </div>
    </>
  );
}
