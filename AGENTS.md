<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Application architecture

- Keep content in the repository and share a validated publication index across search, listings, metadata and feeds so drafts cannot leak into public discovery.
- Use TanStack Start leaf routes and un-nested detail filenames for complete HTML and independent category/detail navigation.
- Define the editorial design system in global CSS and use shared health layout components so pages remain consistent.
- Prerender public concrete paths and generate discovery files from the approved content index at build time so independent hosting needs no database or private service.
- Inquiry forms only prepare messages locally; configured mailto links must never imply confirmed delivery.

- Share build-only public-content enumeration between prerendering and discovery files; both validate complete article bodies and exclude unfinished collections.
- Keep educational tool calculations in pure, independently tested functions with explicit source-boundary rules; UI outputs never provide diagnoses or medication instructions.
- Render reviewer credits only through the verified contributor registry and documented article review dates; a name alone is not verification.
- Derive article anchors and concise excerpts from published Markdown so navigation and summaries do not fabricate new medical claims.
- Generate a published-only content module before build and commit it alongside source; browser search and rendering must never import draft records or bodies.
