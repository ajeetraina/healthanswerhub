/**
 * Agent 3 gate — duplicate / cannibalization detection (deterministic).
 *
 * Compares a candidate (title + description + tags + slug) against the content
 * inventory using free lexical Jaccard similarity (no vector DB, no paid API).
 * Above threshold => duplicate intent; recommend updating the existing article
 * instead of publishing a near-duplicate.
 *
 *   bun automation/scripts/check-duplicates.ts <article-package.json>
 */
import { readFileSync } from "node:fs";
import { buildInventory, type Inventory } from "./audit-content";
import { DUPLICATE, jaccard, tokenSet } from "./policy";

export type DuplicateResult = {
  isDuplicate: boolean;
  bestMatch: { slug: string; titleSimilarity: number; slugOverlap: number } | null;
  recommendation: "publish" | "update-existing";
  matches: { slug: string; titleSimilarity: number; slugOverlap: number }[];
};

type Candidate = { title: string; description?: string; tags?: string[]; slug: string };

export function checkDuplicate(candidate: Candidate, inventory?: Inventory): DuplicateResult {
  const inv = inventory ?? buildInventory();
  const candTokens = tokenSet(
    `${candidate.title} ${candidate.description ?? ""} ${(candidate.tags ?? []).join(" ")}`,
  );
  const candSlugTokens = new Set(candidate.slug.split("-").filter((t) => t.length > 2));

  const matches = inv.items
    .map((item) => {
      const titleSimilarity = jaccard(candTokens, new Set(item.intentTokens));
      const itemSlugTokens = new Set(item.slug.split("-").filter((t) => t.length > 2));
      const slugOverlap = jaccard(candSlugTokens, itemSlugTokens);
      return { slug: item.slug, titleSimilarity, slugOverlap };
    })
    .filter((m) => m.titleSimilarity > 0.2 || m.slugOverlap > 0.2)
    .sort((a, b) => b.titleSimilarity - a.titleSimilarity);

  const bestMatch = matches[0] ?? null;
  const isDuplicate = Boolean(
    bestMatch &&
    (bestMatch.titleSimilarity >= DUPLICATE.titleSimilarityThreshold ||
      bestMatch.slugOverlap >= DUPLICATE.slugTokenOverlapThreshold),
  );

  return {
    isDuplicate,
    bestMatch,
    recommendation: isDuplicate ? "update-existing" : "publish",
    matches: matches.slice(0, 5),
  };
}

if (import.meta.main) {
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: bun automation/scripts/check-duplicates.ts <article-package.json>");
    process.exit(1);
  }
  const pkg = JSON.parse(readFileSync(file, "utf8"));
  const result = checkDuplicate(pkg);
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.isDuplicate ? 2 : 0);
}
