# Traffic pipeline

Every deploy (`.github/workflows/deploy.yml`) runs `announce.ts` after the
site is live:

1. **IndexNow**: new and updated URLs (the live sitemap before the deploy
   compared with the one just built) go to `api.indexnow.org`. That reaches
   Bing (which also powers ChatGPT search, Copilot and DuckDuckGo), Yandex,
   Seznam, Naver and Yep. No account needed. The key is public and served at
   `/2deb01ebbae70bf54d3a4185d586da26.txt`.
2. **Social**: each new blog article is posted to every channel whose
   credentials are set. With none set, nothing is posted.

Daily content supplies the new pages: `daily-health-content.yml` publishes
`POSTS_PER_DAY` articles per day (repo variable, default 1), chosen from what
is trending on Google (see `automation/scripts/discover-trends.ts`).

Run by hand: `bun automation/growth/announce.ts --old live.xml --new public/sitemap.xml --dry-run`.
Resubmit every URL: run "Deploy to Cloudflare" manually with `announce_all`.

## One-time owner setup

| Step | Why | How |
| --- | --- | --- |
| Google Search Console | Google ignores IndexNow; it needs the sitemap and is the main source of search traffic | Add domain property `healthanswerhub.com` (DNS TXT record in Cloudflare), then submit `https://healthanswerhub.com/sitemap.xml` |
| Bing Webmaster Tools | Bing data + faster indexing; feeds ChatGPT search | bing.com/webmasters, "Import from Google Search Console" |
| Search Console API (optional) | Weekly growth report shows queries/pages | Service account with read access; secret `GSC_SA_JSON`, variable `GSC_SITE_URL` |
| Cloudflare analytics token (optional) | Weekly report shows visits | API token with Analytics:Read; secrets `CF_ANALYTICS_API_TOKEN`, `CLOUDFLARE_ZONE_ID` |
| Bluesky | Auto-post new articles | Settings > App passwords; secrets `BLUESKY_HANDLE`, `BLUESKY_APP_PASSWORD` |
| Mastodon | Auto-post new articles | Preferences > Development > New application (scope `write:statuses`); variable `MASTODON_URL` (e.g. `https://mastodon.social`), secret `MASTODON_TOKEN` |
| Telegram channel | Auto-post new articles | Create a bot with @BotFather, add it as channel admin; secret `TELEGRAM_BOT_TOKEN`, variable `TELEGRAM_CHAT_ID` (e.g. `@healthanswerhub`) |
| Two posts a day (optional) | More pages, more long-tail search entries | Repo variable `POSTS_PER_DAY=2` |
