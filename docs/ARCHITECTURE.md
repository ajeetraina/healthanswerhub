# HealthAnswerHub — Architecture

An independent global health editorial site. It is a **content-first static site**:
articles are authored as files, validated at build time, prerendered to HTML, and
served as static assets from Cloudflare — no runtime database and no paid APIs.

- **Framework:** TanStack Start (file-based routes, React 19)
- **Build:** Bun + Vite (rolldown), Tailwind v4
- **Output:** SSR + full static prerender (Nitro, Cloudflare preset)
- **Data:** flat files (`content/`), no DB

## System overview

A standalone diagram (good for slides) lives at
[`public/images/diagrams/site-architecture.svg`](../public/images/diagrams/site-architecture.svg).
The Mermaid version below renders directly on GitHub.

```mermaid
flowchart TB
    subgraph authoring["1 · Authoring (source of truth)"]
        drafts["content/editorial-drafts.json<br/>(article metadata + status)"]
        bodies["content/blog/&lt;slug&gt;.md<br/>(article bodies)"]
        cli["scripts/new-article.ts<br/>content:new / content:check"]
        cli -.scaffolds.-> drafts
        cli -.scaffolds.-> bodies
    end

    subgraph build["2 · Build pipeline (Bun + Vite)"]
        discovery["prebuild: generate-discovery.ts"]
        publication["src/lib/publication.ts<br/>isPublishable() gate"]
        gen["src/generated/published-articles.json"]
        seo["public/ sitemap.xml · rss.xml<br/>llms.txt · site.webmanifest"]
        vite["vite build (TanStack Start)"]
        paths["scripts/public-content.ts<br/>publicPaths = prerender URL list"]

        drafts --> publication
        bodies --> publication
        publication -->|published + valid only| gen
        discovery --> gen
        discovery --> seo
        gen --> vite
        paths --> vite
    end

    subgraph app["3 · Application (React / TanStack Start)"]
        routes["src/routes/*<br/>file-based routes<br/>foo_.$bar.tsx → /foo/:bar"]
        pages["src/components/health/pages.tsx<br/>ArticlePage · ConditionHub · TestReport"]
        libsite["src/lib/site.ts<br/>pageHead · nav · policies"]
        collections["src/lib/collections.ts<br/>reports · conditions · questions"]
        routes --> pages
        pages --> libsite
        pages --> collections
        gen --> pages
    end

    subgraph output["4 · Prerender output (Nitro)"]
        html["Static HTML per route<br/>(canonical trailing-slash URLs)"]
        assets["JS / CSS / images / SVG diagrams"]
        vite --> html
        vite --> assets
        routes --> vite
    end

    subgraph deploy["5 · Delivery"]
        cf["Cloudflare (static hosting / CDN)"]
        lovable["Lovable (connected editor)"]
        html --> cf
        assets --> cf
        seo --> cf
    end

    visitor(["Visitor / search crawler / LLM"]) --> cf
    lovable -.syncs repo.-> authoring
```

## How a page gets to the browser

1. **Authoring.** An article is two files: a metadata record in
   `content/editorial-drafts.json` and a Markdown body in `content/blog/<slug>.md`.
   `scripts/new-article.ts` (`bun run content:new` / `content:check`) scaffolds and
   validates them.
2. **Publication gate.** At build, `isPublishable()` in `src/lib/publication.ts` lets
   **only** records with `status: published` *and* a fully valid schema through. Drafts
   never reach search, sitemap, listings, or the browser.
3. **Discovery.** `prebuild` runs `scripts/generate-discovery.ts`, which emits
   `src/generated/published-articles.json` (the data the app reads) plus
   `sitemap.xml`, `rss.xml`, `llms.txt`, and the web manifest.
4. **Render.** TanStack Start's file-based routes in `src/routes/` render through shared
   components in `src/components/health/pages.tsx`, pulling SEO/head from `src/lib/site.ts`
   and content collections from `src/lib/collections.ts`.
5. **Prerender.** `scripts/public-content.ts` exposes `publicPaths` — the single source of
   truth for which URLs are prerendered (shared with `vite.config.ts`). Nitro (Cloudflare
   preset) emits one static HTML file per route, canonical URLs always trailing-slash.
6. **Deliver.** Static HTML + assets + SEO files ship to Cloudflare. Visitors, search
   crawlers, and LLM agents hit the CDN directly — no server round-trip, no DB.

## Key conventions

- **Routing:** `foo_.$bar.tsx` un-nests to `/foo/:bar` (leaf route, full HTML). Detail
  routes throw `notFound()` for unknown slugs.
- **URLs:** always trailing-slash except `/`.
- **Single source of truth for URLs:** `scripts/public-content.ts` `publicPaths`.
- **Lovable:** the repo is connected to Lovable — don't force-push; the `AGENTS.md`
  LOVABLE block governs DB/generated files.
