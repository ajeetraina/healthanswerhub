import { mkdirSync, writeFileSync } from "node:fs";
import { site } from "../src/lib/site";
import { securityTxt } from "./security-txt";
import { published, publishedWhoUpdates, publicPaths as paths } from "./public-content";
const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
mkdirSync("public", { recursive: true });
mkdirSync("public/.well-known", { recursive: true });
mkdirSync("src/generated", { recursive: true });
writeFileSync("src/generated/published-articles.json", JSON.stringify(published, null, 2) + "\n");
writeFileSync(
  "src/generated/who-updates.json",
  JSON.stringify(publishedWhoUpdates, null, 2) + "\n",
);
const lastmodBySlug = new Map(
  published.map((a) => [`/blog/${a.slug}/`, a.updatedDate || a.publishedDate]),
);
if (publishedWhoUpdates[0])
  lastmodBySlug.set("/global-health/who/", publishedWhoUpdates[0].checkedDate);
writeFileSync(
  "public/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths
    .map((p) => {
      const lastmod = lastmodBySlug.get(p);
      return `<url><loc>${site.origin}${p}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`;
    })
    .join("")}</urlset>`,
);
writeFileSync(
  "public/rss.xml",
  `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>HealthAnswerHub</title><link>${site.origin}</link><description>Your Health Questions. Evidence-Based Answers.</description>${published.map((a) => `<item><title>${escape(a.title)}</title><link>${a.canonicalUrl}</link><guid>${a.canonicalUrl}</guid><description>${escape(a.description)}</description><pubDate>${new Date(a.publishedDate).toUTCString()}</pubDate></item>`).join("")}</channel></rss>`,
);
writeFileSync(
  "public/llms.txt",
  `# HealthAnswerHub\n\nIndependent educational health information. Not medical advice.\n\n## Publication standards\n- [Editorial standards](${site.origin}/editorial-policy/)\n- [Medical disclaimer](${site.origin}/medical-disclaimer/)\n\n## Approved articles\n${published.map((a) => `- [${a.title}](${a.canonicalUrl})`).join("\n")}\n\n## WHO guidelines and updates\n- [WHO guidelines and updates, explained](${site.origin}/global-health/who/)\n\nThis experimental file does not guarantee AI citations or rankings.\n`,
);
writeFileSync(
  "public/site.webmanifest",
  JSON.stringify({
    name: "HealthAnswerHub",
    short_name: "HealthAnswerHub",
    start_url: "/",
    display: "standalone",
    theme_color: "#ffffff",
    background_color: "#ffffff",
    icons: [
      { src: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  }),
);
writeFileSync("public/.well-known/security.txt", securityTxt());
console.log(
  `Generated discovery files: ${paths.length} indexable pages, ${published.length} approved articles, ${publishedWhoUpdates.length} WHO updates. Drafts excluded.`,
);
