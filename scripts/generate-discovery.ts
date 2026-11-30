import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { pageTitles, site } from "../src/lib/site";
import { isPublishable, type Article } from "../src/lib/publication";
const drafts = JSON.parse(readFileSync("content/editorial-drafts.json", "utf8")) as Article[];
const records = drafts.map((a) => ({
  ...a,
  body: existsSync(`content/blog/${a.slug}.md`)
    ? readFileSync(`content/blog/${a.slug}.md`, "utf8")
    : a.body,
}));
for (const article of records)
  if (article.status === "published" && !isPublishable(article))
    throw new Error(`Publication validation failed: ${article.slug}`);
const published = records.filter(isPublishable);
const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const empty = new Set([
  "conditions",
  "symptoms",
  "tests",
  "treatments",
  "lifestyle",
  "nutrition",
  "mental-health",
  "womens-health",
  "mens-health",
  "childrens-health",
  "senior-health",
  "questions",
  "healthcare-costs",
  "countries",
  "news",
  "blog",
  "authors",
  "medical-reviewers",
]);
const paths = [
  "/",
  ...Object.keys(pageTitles)
    .filter((p) => !empty.has(p))
    .map((p) => `/${p}/`),
  ...published.map((a) => `/blog/${a.slug}/`),
];
mkdirSync("public", { recursive: true });
writeFileSync(
  "public/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((p) => `<url><loc>${site.origin}${p}</loc></url>`).join("")}</urlset>`,
);
writeFileSync(
  "public/rss.xml",
  `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>HealthAnswerHub</title><link>${site.origin}</link><description>Your Health Questions. Evidence-Based Answers.</description>${published.map((a) => `<item><title>${escape(a.title)}</title><link>${a.canonicalUrl}</link><guid>${a.canonicalUrl}</guid><description>${escape(a.description)}</description><pubDate>${new Date(a.publishedDate).toUTCString()}</pubDate></item>`).join("")}</channel></rss>`,
);
writeFileSync(
  "public/llms.txt",
  `# HealthAnswerHub\n\nIndependent educational health information. Not medical advice.\n\n## Publication standards\n- [Editorial standards](${site.origin}/editorial-policy/)\n- [Medical disclaimer](${site.origin}/medical-disclaimer/)\n\n## Approved articles\n${published.map((a) => `- [${a.title}](${a.canonicalUrl})`).join("\n")}\n\nThis experimental file does not guarantee AI citations or rankings.\n`,
);
writeFileSync(
  "public/site.webmanifest",
  JSON.stringify({
    name: "HealthAnswerHub",
    short_name: "HealthAnswerHub",
    start_url: "/",
    display: "standalone",
    icons: [{ src: "/favicon.ico", sizes: "32x32", type: "image/x-icon" }],
  }),
);
console.log(
  `Generated discovery files: ${paths.length} indexable pages, ${published.length} approved articles. Drafts excluded.`,
);
