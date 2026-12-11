# Authoring workflow (2–3 articles/day)

This is the fast path for adding evidence-based articles without hand-editing the
37-field JSON array or guessing the required metadata. Every new article starts as
a **draft** and never reaches the live site until you explicitly publish it — this
protects the site's medical credibility (Google treats health content as YMYL and
penalises high-volume, unreviewed content farms).

## 1. Scaffold a new draft

```bash
bun run content:new --title "How HbA1c Reflects Long-Term Blood Sugar" --category diabetes \
  --description "What the HbA1c test measures, why it matters, and how to read your result." \
  --tags "hba1c,blood sugar,diabetes"
```

Flags:

| Flag            | Required | Default                          |
| --------------- | -------- | -------------------------------- |
| `--title`       | yes      | —                                |
| `--category`    | yes      | — (see vocabulary below)         |
| `--slug`        | no       | derived from title               |
| `--description` | no       | the title                        |
| `--author`      | no       | `HealthAnswerHub Editorial Team` |
| `--tags`        | no       | the category words               |

**Categories:** `diabetes`, `liver-health`, `heart-health`, `pcos`, `womens-health`,
`metabolic-health`, `hypertension`, `kidney-health`, `thyroid-health`,
`iron-deficiency-anaemia`, `vitamin-d-deficiency`, `vitamin-b12-deficiency`,
`nutrition`, `mental-health`. The category links the article into its condition hub.

This command:

- appends a fully-structured **draft** record to `content/editorial-drafts.json`
  (canonical URL, dates, SEO fields all pre-filled correctly);
- writes `content/blog/<slug>.md` with a skeleton that bakes in the article
  template: direct-answer intro, a **comparison table**, an **inline diagram
  figure**, FAQ headings, and a "When to see a doctor" section;
- drops a branded **SVG diagram placeholder** at
  `public/images/diagrams/<slug>.svg` so the post renders a visual immediately.

## 2. Fill it in

1. **Body** — edit `content/blog/<slug>.md`, replacing every `<!-- TODO -->`.
   - The first paragraph becomes the "At a glance" summary and the AI-search
     answer, so make it a clear, standalone answer to the title's question.
   - Markdown tables render as responsive, scrollable cards.
   - Markdown images (`![caption](/path.svg)`) render as captioned, lazy-loaded,
     CLS-safe figures. The alt text becomes the caption.
2. **Featured image** — add `public/images/<slug>.webp` (1200×800, WebP) and set
   `featuredImageAlt` on the record. Use a descriptive, non-decorative alt.
3. **Diagram** — replace `public/images/diagrams/<slug>.svg` with a real
   illustration when ready (SVG keeps it sharp and tiny).
4. **References** — add at least one authoritative source
   (WHO / NHS / CDC / Mayo Clinic / NIDDK / Cleveland Clinic …) to the record's
   `references` array. Each needs a `title`, an `https://` `url`, and a `date`.

## 3. Check readiness

```bash
bun run content:check <slug>     # one article
bun run content:check            # every draft, with a summary count
```

It lists exactly what each draft still needs to pass publication validation
(missing references, missing image file, leftover TODO markers, etc.).

## 4. Publish

When `content:check` shows `✓ ready to publish`:

1. Set `"status": "published"` on the record (and `updatedDate` if revising a live
   post).
2. Run `bun run content:validate` — it regenerates the sitemap, RSS, `llms.txt`
   and `published-articles.json`, and **throws** if any published record is
   invalid, so an incomplete article can't slip live.
3. Commit and push. The prerender build (`bun run build`) picks it up.

## Guardrails (non-negotiable for a health site)

- Never fabricate authors, medical reviewers, credentials, review dates, ratings
  or statistics. Leave `medicalReviewer`/`reviewedDate` empty until a real review
  happens.
- Cite authoritative sources inline next to specific medical claims.
- Never diagnose from a single symptom or lab result; keep "When to see a doctor"
  guidance clear.
- For sponsored posts set `sponsored: true` plus `sponsorName` and `disclosure`;
  outbound paid links automatically get `rel="sponsored"`.
