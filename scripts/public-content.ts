import { readFileSync, existsSync } from "node:fs";
import { isPublishable, type Article } from "../src/lib/publication";
import { pageTitles } from "../src/lib/site";
import {
  collectionAvailable,
  publishedCollectionSections,
  conditionTitles,
  reports,
} from "../src/lib/collections";
import { conditionDiet } from "../src/lib/condition-diet";
import { toolDefinitions } from "../src/lib/health-tools";
import { contributors } from "../src/lib/contributors";
import { isPublishableWhoUpdate, sortWhoUpdates, type WhoUpdate } from "../src/lib/who-updates";
export const records = (
  JSON.parse(readFileSync("content/editorial-drafts.json", "utf8")) as Article[]
).map((a) => ({
  ...a,
  body: existsSync(`content/blog/${a.slug}.md`)
    ? readFileSync(`content/blog/${a.slug}.md`, "utf8")
    : a.body,
}));
for (const article of records)
  if (article.status === "published" && !isPublishable(article))
    throw new Error(`Publication validation failed: ${article.slug}`);
export const published = records.filter(isPublishable);
const whoRecords = existsSync("content/who-updates.json")
  ? (JSON.parse(readFileSync("content/who-updates.json", "utf8")) as WhoUpdate[])
  : [];
for (const update of whoRecords)
  if (update.status === "published" && !isPublishableWhoUpdate(update))
    throw new Error(`WHO update validation failed: ${update.id}`);
export const publishedWhoUpdates = sortWhoUpdates(whoRecords.filter(isPublishableWhoUpdate));
const unfinished = new Set([
  "countries",
  "news",
  "medical-reviewers",
  "mental-health",
  "mens-health",
  "childrens-health",
  "senior-health",
  "healthcare-costs",
]);
export const publicPaths = [
  ...new Set([
    "/",
    ...Object.keys(pageTitles)
      .filter(
        (p) =>
          !unfinished.has(p) &&
          (!publishedCollectionSections.includes(p) || collectionAvailable(published, p)),
      )
      .map((p) => `/${p}/`),
    "/medicines/",
    "/tools/",
    ...toolDefinitions.map((t) => `/tools/${t.slug}/`),
    "/global-health/who/",
    "/authors/",
    ...contributors.map((c) => `/authors/${c.slug}/`),
    // Condition pages with genuine content: published articles OR foods-to-eat diet guidance.
    ...Array.from(
      new Set([
        ...Object.keys(conditionTitles).filter((k) =>
          collectionAvailable(published, "conditions", k),
        ),
        ...Object.keys(conditionDiet),
      ]),
    ).map((k) => `/conditions/${k}/`),
    ...reports.map((r) => `/tests/${r.slug}/`),
    ...published.map((a) => `/blog/${a.slug}/`),
  ]),
];
