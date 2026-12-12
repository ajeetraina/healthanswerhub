# HealthAnswerHub

An independent, English-first global healthcare editorial frontend built with React 19, TypeScript, TanStack Start and Tailwind CSS v4. No database, paid API, Lovable Cloud or account system is required. Do not use this site for diagnosis or individual treatment recommendations.

## Architecture

HealthAnswerHub is a **content-first static site**: articles are authored as flat files, gated and validated at build time, prerendered to one HTML file per route, and served as static assets from a CDN. There is no runtime database and no paid API.

```mermaid
flowchart TB
    subgraph authoring["1 · Authoring (source of truth)"]
        drafts["content/editorial-drafts.json<br/>article metadata + status"]
        bodies["content/blog/&lt;slug&gt;.md<br/>article bodies"]
        cli["scripts/new-article.ts<br/>content:new / content:check"]
        cli -.scaffolds.-> drafts
        cli -.scaffolds.-> bodies
    end

    subgraph build["2 · Build pipeline (Bun + Vite)"]
        publication["src/lib/publication.ts<br/>isPublishable() gate"]
        discovery["prebuild: generate-discovery.ts"]
        gen["src/generated/published-articles.json"]
        seo["public/ sitemap.xml · rss.xml<br/>llms.txt · site.webmanifest"]
        paths["scripts/public-content.ts<br/>publicPaths = prerender URL list"]
        vite["vite build (TanStack Start)"]

        drafts --> publication
        bodies --> publication
        publication -->|published + valid only| gen
        discovery --> gen
        discovery --> seo
        gen --> vite
        paths --> vite
    end

    subgraph app["3 · Application (React / TanStack Start)"]
        routes["src/routes/*<br/>file-based routes"]
        pages["src/components/health/pages.tsx<br/>ArticlePage · ConditionHub · TestReport"]
        libsite["src/lib/site.ts · collections.ts<br/>head · nav · collections"]
        routes --> pages
        pages --> libsite
        gen --> pages
    end

    subgraph output["4 · Prerender output (Nitro, Cloudflare preset)"]
        html["Static HTML per route<br/>canonical trailing-slash URLs"]
        assets["JS / CSS / images / SVG diagrams"]
        vite --> html
        vite --> assets
        routes --> vite
    end

    cf["Cloudflare (static hosting / CDN)"]
    html --> cf
    assets --> cf
    seo --> cf
    visitor(["Visitor / search crawler / LLM"]) --> cf
    lovable["Lovable (connected editor)"] -.syncs repo.-> authoring
```

**How a page reaches the browser:** an article is two files (a metadata record in `content/editorial-drafts.json` and a Markdown body in `content/blog/<slug>.md`); at build, `isPublishable()` lets only `status: published` records with a valid schema through, so drafts never reach search, sitemap, listings or the browser; `generate-discovery.ts` emits `src/generated/published-articles.json` plus the SEO files; `scripts/public-content.ts` `publicPaths` is the single source of truth for which URLs are prerendered; Nitro emits one static HTML file per route and the whole bundle ships to Cloudflare — no server round-trip, no DB.

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the full walkthrough and a slide-ready SVG at [`public/images/diagrams/site-architecture.svg`](public/images/diagrams/site-architecture.svg).

### Site structure

Pages come from TanStack Start file-based routing in `src/routes/`. A flat file maps to a page (`about.tsx` → `/about/`); a `foo_.$bar.tsx` leaf un-nests to a detail route (`/foo/:bar/`) that throws `notFound()` for unknown slugs. Collection detail pages only exist for content that passes the publication gate — the prerendered URL set is enumerated in `scripts/public-content.ts` (`publicPaths`). All canonical URLs are trailing-slash except `/`. See [`src/routes/README.md`](src/routes/README.md) for the routing conventions.

```text
/                                 Home (index.tsx)

Content collections            index route + per-item detail route
  /blog/            /blog/<slug>/            Articles (editorial drafts, published only)
  /conditions/      /conditions/<condition>/ Condition explainer hubs
  /symptoms/        /symptoms/<symptom>/     Symptom explainers
  /tests/           /tests/<test>/           Lab/diagnostic test reports
  /treatments/      /treatments/<treatment>/ Treatment explainers
  /questions/       /questions/<question>/   Q&A pages
  /nutrition/                                Nutrition hub
  /lifestyle/                                Lifestyle hub
  /medicines/                                Links to published treatment explainers

Tools & people
  /tools/           /tools/<tool>/           BMI, HbA1c/eAG, glucose, BP, GI calculators
  /authors/         /authors/<slug>/         Contributor profiles
  /medical-reviewers/ /medical-reviewers/<slug>/   Reviewer profiles

Audience hubs                    womens-health, mens-health, childrens-health,
                                 senior-health, mental-health, healthcare-costs, news
  /countries/       /countries/<country>/    Country context

Utility & informational
  /search/                                   Local in-browser search (published content)
  /about/ /contact/ /advertise/ /write-for-us/
  Policies: /editorial-policy/ /fact-checking-policy/ /corrections-policy/
            /medical-review-policy/ /advertising-policy/ /medical-disclaimer/
            /privacy-policy/ /terms/
```

Empty collections and unfinished hubs (e.g. `news`, `countries`, audience hubs without content) are excluded from `publicPaths`, so they are not prerendered, not in the sitemap, and return 404 until they have genuine content.

## Local development

Install Bun (https://bun.sh), clone your GitHub repository, then:

```sh
bun install
bun run dev
bun run test
bun run content:validate
bun run build
```

`prebuild` validates publication data and generates sitemap.xml, rss.xml, llms.txt, the manifest and a published-only browser content module. `vite.config.ts` explicitly prerenders the homepage, informational pages, category routes and configured country/test pages. Search runs locally in the browser, using published content only. No private service is needed for these features.

## Content publishing through GitHub

The existing repository contains 10 published articles and 21 unpublished draft records. Preserve published article URLs and content. Never change a draft’s status just to populate the website.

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

- **Inquiry email:** the existing `site.contactEmail` is preserved. Contributor/advertiser/contact forms prepare messages locally. Configured mailto opens the visitor's email application; it does not confirm delivery.
- **Newsletter:** intentionally inactive and hidden from the homepage. Configure a real mailing provider and consent/privacy requirements before enabling subscriptions. `site.newsletterUrl` is reserved for that integration.
- **Authors and medical reviewers:** no fabricated profiles, credentials or review badges. Verify identities and credentials before publishing real profiles.
- **Medical content:** unpublished drafts still require factual checking and approval; no drafts were published by the redesign. Empty collections remain noindex and are hidden from homepage discovery.
- **Legal:** editorial safeguards are visible; launch privacy/terms must receive legal review and match actual business operations before commercial launch.
- **Localization:** English only. The header displays Global · English; no nonfunctional locale selectors are shown. Approved translations and actual routes/hreflang are required before adding another edition.
- **Analytics:** none enabled. Add consent before third-party tracking where required. Never send health search terms or personal inquiry data to analytics.
- **AI crawlers:** configure public crawler permissions in `public/robots.txt`. llms.txt is experimental, not a ranking guarantee.
- **Domain:** metadata uses the requested healthanswerhub.com domain. Connecting a domain and publishing is a separate deployment step.

## Assets and accessibility

Original generated editorial illustrations/photos are bundled with descriptive alt text and explicit dimensions. The speech-bubble pulse logo is rendered by the shared shell. The favicon and social template are original local assets. Below-the-fold images are lazy loaded; reduced-motion preferences are respected. Main navigation, search and forms have accessible labels. No third-party tracking is enabled.

## Incremental discovery and tools refresh

- Homepage questions and live suggestions link to the existing published article URLs. Empty regional, newsletter and news sections are hidden.
- `/conditions/<topic>/` gathers existing published explainers with links to their symptom, test, treatment and question sections; it is not a new or duplicated medical article.
- `/tests/` and six existing `/tests/<test>/` URLs provide concise source-backed test explanations and links to full articles where available. No universal result ranges or automatic diagnoses are invented.
- `/medicines/` links to existing published condition treatment explainers, not a prescribing or drug-dose database.
- `/tools/` contains five independent pages: BMI, HbA1c/eAG, glucose units, blood pressure and GI. Calculations use pure tested functions; inputs stay on the page. Reference methods and limitations are visible without running the tool.
- Article contents links cover every level-two and level-three Markdown heading with unique anchors. Mobile contents are collapsible below the title and byline. At-a-glance copy and takeaways are extracted only from existing published material.
- Contributor profiles are configured in `src/lib/contributors.ts`. The current editorial organization is not a fictional doctor. Personal medical-review credit requires verified identity, reviewer eligibility and a recorded review date.
- `scripts/public-content.ts` shares validated URL enumeration between discovery generation and prerendering; sitemap URLs match canonical, indexable pages. No sitemap lastmod is emitted because no authoritative significant-change timestamps are maintained for all pages.
- `src/generated/published-articles.json` is refreshed by `bun run content:validate` and prebuild. It contains only validated published records/bodies; no draft index or draft Markdown is imported into browser modules. Commit regenerated source when editing content.

### Modified file groups

Homepage and shared navigation: `src/components/health/discovery.tsx`, `shell.tsx`, and `src/styles.css`. Article, collection and report presentation: `pages.tsx`, `article-navigation.tsx`, `profiles.tsx`. Tools: `tools.tsx`, `src/lib/health-tools.ts`, and tool routes. Shared publication/discovery logic: `collections.ts`, `contributors.ts`, `article-outline.ts`, `content.ts`, `scripts/public-content.ts`, `scripts/generate-discovery.ts`, `vite.config.ts` and generated publication/discovery files. Existing collection, article, author, report and root metadata were extended; no existing URLs were renamed. Tests cover calculations, publication isolation, heading anchors and all public discovery route matches.

### Remaining gaps

No genuine personal author/reviewer credentials or review evidence were supplied, so no such profiles or badges are fabricated. The reports library is an introductory reference library; comprehensive new CBC/lipid/kidney/thyroid articles require editorial approval. No video material was supplied, so no video or transcript was invented. More original illustrations can be commissioned later; existing medical illustrations are reused with dimensions and appropriate loading. Independent production deployment, emitted prerender-file inspection and measured Core Web Vitals remain to be verified in the actual hosting environment; development HTML checks alone do not prove a static export or field performance. Page title and description changes reach the live domain only after publishing the updated build.
