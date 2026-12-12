/**
 * Agent 3 helper — Existing Content & Duplicate Detection (deterministic part).
 *
 * Builds a content inventory of every PUBLISHED article from the existing
 * content store (content/editorial-drafts.json + content/blog/<slug>.md) so the
 * discovery and duplicate agents can reason about overlap WITHOUT a parallel
 * database. Reuses the repo's own Article type. Read-only.
 *
 *   bun automation/scripts/audit-content.ts            # writes state/content-inventory.json
 *   bun automation/scripts/audit-content.ts --print    # also prints a summary
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isPublishable, type Article } from "../../src/lib/publication";
import { PATHS, tokenSet } from "./policy";

export type InventoryItem = {
  slug: string;
  title: string;
  category: string;
  tags: string[];
  description: string;
  canonicalUrl: string;
  intentTokens: string[];
};

export type Inventory = {
  generatedAt: string;
  publishedCount: number;
  categories: Record<string, number>;
  items: InventoryItem[];
};

export function loadRecords(): Article[] {
  const raw = JSON.parse(readFileSync(PATHS.drafts, "utf8")) as Article[];
  return raw.map((a) => ({
    ...a,
    body: existsSync(join(PATHS.blogDir, `${a.slug}.md`))
      ? readFileSync(join(PATHS.blogDir, `${a.slug}.md`), "utf8")
      : a.body,
  }));
}

export function buildInventory(records = loadRecords()): Inventory {
  const published = records.filter(isPublishable);
  const categories: Record<string, number> = {};
  const items: InventoryItem[] = published.map((a) => {
    categories[a.category] = (categories[a.category] ?? 0) + 1;
    return {
      slug: a.slug,
      title: a.title,
      category: a.category,
      tags: a.tags,
      description: a.description,
      canonicalUrl: a.canonicalUrl,
      intentTokens: [...tokenSet(`${a.title} ${a.description} ${a.tags.join(" ")}`)],
    };
  });
  return {
    generatedAt: new Date().toISOString(),
    publishedCount: published.length,
    categories,
    items,
  };
}

if (import.meta.main) {
  const inv = buildInventory();
  mkdirSync(PATHS.state, { recursive: true });
  writeFileSync(PATHS.inventory, JSON.stringify(inv, null, 2) + "\n");
  console.log(`✓ Inventoried ${inv.publishedCount} published articles → ${PATHS.inventory}`);
  if (process.argv.includes("--print")) {
    for (const [cat, n] of Object.entries(inv.categories).sort((a, b) => b[1] - a[1]))
      console.log(`  ${cat}: ${n}`);
  }
}
