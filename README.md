# HealthAnswerHub

An independent, English-first global healthcare editorial frontend built with React 19, TypeScript, TanStack Start and Tailwind CSS v4. No database, paid API, Lovable Cloud or account system is required. Do not use this site for diagnosis or individual treatment recommendations.

## Local development

Install Bun (https://bun.sh), clone your GitHub repository, then:

```sh
bun install
bun run dev
bun run test
bun run content:validate
bun run build
```

`prebuild` validates publication data and generates sitemap.xml, rss.xml, llms.txt and the manifest. `vite.config.ts` explicitly prerenders the homepage, informational pages, category routes and configured country/test pages. Search runs locally in the browser, using published content only. No private service is needed for these features.

## Content publishing through GitHub

The initial 30 entries in `content/editorial-drafts.json` are structured editorial drafts, with empty Markdown bodies in `content/blog/`. They are NOT medical articles and are NOT approved. Do not change status just to populate the website.

1. Add/update metadata in `content/editorial-drafts.json`; write the body in `content/blog/<slug>.md`. Markdown supports headings, lists, comparison tables, source links and FAQ sections. Raw HTML is not enabled. Use headings for key takeaways and frequently asked questions where appropriate.
2. Add a real author, evidence-based body, description, descriptive image alt text, image, source titles/HTTPS URLs/source publication dates, publication/update dates, language, country context and canonical URL. Optional medical reviewers must be real, verified and include a review date.
3. For sponsored content, include sponsorName and disclosure. The article template labels sponsorship and marks Markdown links in sponsored articles with rel="sponsored". Do not use raw HTML to bypass link handling.
4. Have the actual article reviewed and approved; move from `draft` to `pending-review` to `published` only after the appropriate checks. Archived, pending and draft content is excluded from search, sitemap, RSS and listings. Missing article URLs return 404.
5. Published article URLs are automatically included in the prerender configuration from their metadata. Only public approved pages belong in the sitemap; empty categories are noindex. Never bypass validation by calling Vite directly.
6. Run `bun run content:validate`, `bun run test`, then `bun run build`. Commit the source and generated discovery files using your GitHub workflow.

Every article supports title, slug, description, category, subcategory, tags, featuredImage, featuredImageAlt, author, medicalReviewer, publishedDate, updatedDate, reviewedDate, readingTime, language, country, references, relatedArticles, seoTitle, seoDescription, canonicalUrl, sponsored, sponsorName, disclosure, status and body. Directory architecture is prepared for conditions, symptoms, tests, treatments, questions, lifestyle, nutrition, countries, blog, authors and reviewers. Do not create duplicate indexable URLs for an article.

## Independent deployment

The default supported deployment is a Cloudflare-compatible TanStack Start build, which can serve static prerendered pages and SSR deep links without a proprietary backend.

For Cloudflare Pages static hosting, use `bun run build`, then inspect the build output to locate the client/static output containing `index.html` and all prerendered `<path>/index.html` files (typically `dist/client`). Set that as the Pages output directory **only after confirming those files exist**. Do not upload server bundle files as static assets. Set `NODE_VERSION` to a current supported LTS and install Bun in the build environment if needed. Dynamic article paths must be explicitly listed for prerendering. Unknown article and draft routes must return 404, not a SPA fallback. Do not add an all-path SPA rewrite which would hide 404 responses or serve empty metadata. Trailing slash canonical URLs are used throughout metadata and discovery files; links work through TanStack routing.

This app has been exercised through the running development preview, not an external Cloudflare Pages deployment. The platform runs the production build automatically. Inspect its prerender output and independently verify uploaded deep links before launching a custom domain. No achieved Lighthouse score or Core Web Vitals result is claimed.

## Configuration before launch

- **Inquiry email:** `site.contactEmail` in `src/lib/site.ts` is intentionally empty. The user must supply the real receiving address. Until configured, contributor/advertiser/contact forms prepare downloadable text only. Configured mailto opens the visitor's email application; it does not confirm delivery.
- **Newsletter:** intentionally inactive and labelled coming soon. Configure a real mailing provider and consent/privacy requirements before enabling subscriptions. `site.newsletterUrl` is reserved for that integration.
- **Authors and medical reviewers:** no fabricated profiles, credentials or review badges. Verify identities and credentials before publishing real profiles.
- **Medical content:** all 30 launch entries require actual writing, factual checking and approval. Empty collections are intentionally noindex.
- **Legal:** editorial safeguards are visible; launch privacy/terms must receive legal review and match actual business operations before commercial launch.
- **Localization:** English only. Other languages are disabled in the selector until approved translations and their actual routes/hreflang exist. Region selection does not imply a translated edition or change clinical recommendations.
- **Analytics:** none enabled. Add consent before third-party tracking where required. Never send health search terms or personal inquiry data to analytics.
- **AI crawlers:** configure public crawler permissions in `public/robots.txt`. llms.txt is experimental, not a ranking guarantee.
- **Domain:** metadata uses the requested healthanswerhub.com domain. Connecting a domain and publishing is a separate deployment step.

## Assets and accessibility

Original generated editorial illustrations/photos are bundled with descriptive alt text and explicit dimensions. The speech-bubble pulse logo is rendered by the shared shell. The favicon and social template are original local assets. Below-the-fold images are lazy loaded; reduced-motion preferences are respected. Main navigation, search and forms have accessible labels. No third-party tracking is enabled.
