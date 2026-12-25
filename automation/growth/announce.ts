/**
 * Traffic pipeline — runs after every successful deploy (deploy.yml).
 *
 *   bun automation/growth/announce.ts --old <live-sitemap.xml> --new <built-sitemap.xml> [--dry-run] [--all]
 *
 * 1. IndexNow: tells Bing (which also feeds ChatGPT search, Copilot and
 *    DuckDuckGo), Yandex, Seznam, Naver and Yep that pages are new or changed,
 *    so they are crawled in hours instead of weeks. Keyless account: the key
 *    is public by design and served at /<key>.txt. Google does not use
 *    IndexNow; it reads the sitemap (submit it once in Search Console).
 * 2. Social: posts each NEW blog article to every channel whose secrets are
 *    set (Bluesky, Mastodon, Telegram). Channels without secrets are skipped,
 *    so nothing is posted until the owner adds credentials.
 *
 * The URL list comes from diffing the sitemap that was live before the deploy
 * against the one just built, so only genuinely new/updated pages are sent.
 * It never throws on a failed channel: failures are reported and the deploy
 * stays green.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const SITE = "https://healthanswerhub.com";
// Public IndexNow key (not a secret: search engines fetch it from /<key>.txt).
export const INDEXNOW_KEY = "2deb01ebbae70bf54d3a4185d586da26";
// More new articles than this in one deploy means the "before" snapshot was
// probably wrong (fetch failed, first run): don't flood social channels.
export const MAX_SOCIAL_POSTS = 3;

export type SitemapEntry = { loc: string; lastmod: string };

export function parseSitemap(xml: string): SitemapEntry[] {
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)]
    .map((m) => ({
      loc: /<loc>([^<]+)<\/loc>/.exec(m[1])?.[1].trim() ?? "",
      lastmod: /<lastmod>([^<]+)<\/lastmod>/.exec(m[1])?.[1].trim() ?? "",
    }))
    .filter((e) => e.loc);
}

/** New URLs, and URLs whose lastmod changed, between two sitemaps. */
export function diffSitemaps(
  oldEntries: SitemapEntry[] | null,
  newEntries: SitemapEntry[],
): { added: string[]; changed: string[] } {
  if (!oldEntries) return { added: newEntries.map((e) => e.loc), changed: [] };
  const before = new Map(oldEntries.map((e) => [e.loc, e.lastmod]));
  const added: string[] = [];
  const changed: string[] = [];
  for (const e of newEntries) {
    if (!before.has(e.loc)) added.push(e.loc);
    else if (before.get(e.loc) !== e.lastmod) changed.push(e.loc);
  }
  return { added, changed };
}

export const isArticleUrl = (u: string) =>
  /^https:\/\/healthanswerhub\.com\/blog\/[^/]+\/?$/.test(u);

type Article = { slug: string; title: string; description: string; tags?: string[] };

export function withUtm(url: string, source: string): string {
  const u = new URL(url);
  u.searchParams.set("utm_source", source);
  u.searchParams.set("utm_medium", "social");
  u.searchParams.set("utm_campaign", "new-article");
  return u.toString();
}

const hashtag = (t: string) =>
  "#" +
  t
    .replace(/[^a-z0-9]+/gi, " ")
    .trim()
    .split(" ")
    .map((w, i) => (i ? w[0]?.toUpperCase() + w.slice(1) : w))
    .join("");

/** Plain-text post that fits `limit` characters including the link. */
export function composePost(a: Article, url: string, limit: number, tags = true): string {
  const tagLine = tags ? (a.tags ?? []).slice(0, 3).map(hashtag).join(" ") : "";
  const tail = ["", url, tagLine].filter((x, i) => i === 0 || x).join("\n");
  let desc = a.description;
  const head = () => `${a.title}\n\n${desc}`;
  while (desc && head().length + tail.length + 1 > limit) {
    desc = desc.split(" ").slice(0, -1).join(" ");
    if (desc) desc = desc.replace(/[,;:.]?$/, "…");
  }
  const text = (desc ? head() : a.title) + "\n" + tail;
  return text.length <= limit ? text : `${a.title.slice(0, limit - url.length - 2)}\n${url}`;
}

type Fetch = typeof fetch;
type Result = { channel: string; ok: boolean; detail: string };

export async function submitIndexNow(urls: string[], f: Fetch = fetch): Promise<Result> {
  if (!urls.length) return { channel: "indexnow", ok: true, detail: "nothing to submit" };
  const res = await f("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(SITE).host,
      key: INDEXNOW_KEY,
      keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`,
      urlList: urls.slice(0, 10_000),
    }),
  });
  // 200 = accepted, 202 = accepted pending key validation.
  return {
    channel: "indexnow",
    ok: res.status === 200 || res.status === 202,
    detail: `HTTP ${res.status}, ${urls.length} URL(s)`,
  };
}

async function postBluesky(
  a: Article,
  url: string,
  env: NodeJS.ProcessEnv,
  f: Fetch,
): Promise<Result> {
  const service = env.BLUESKY_SERVICE || "https://bsky.social";
  const s = await f(`${service}/xrpc/com.atproto.server.createSession`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ identifier: env.BLUESKY_HANDLE, password: env.BLUESKY_APP_PASSWORD }),
  });
  if (!s.ok) return { channel: "bluesky", ok: false, detail: `login HTTP ${s.status}` };
  const { accessJwt, did } = (await s.json()) as { accessJwt: string; did: string };
  const link = withUtm(url, "bluesky");
  // Bluesky does not auto-link text, so the link rides in an external card.
  const text = composePost(a, "", 300, false).trim();
  const r = await f(`${service}/xrpc/com.atproto.repo.createRecord`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${accessJwt}` },
    body: JSON.stringify({
      repo: did,
      collection: "app.bsky.feed.post",
      record: {
        $type: "app.bsky.feed.post",
        text,
        createdAt: new Date().toISOString(),
        embed: {
          $type: "app.bsky.embed.external",
          external: { uri: link, title: a.title, description: a.description },
        },
      },
    }),
  });
  return { channel: "bluesky", ok: r.ok, detail: `HTTP ${r.status}` };
}

async function postMastodon(
  a: Article,
  url: string,
  env: NodeJS.ProcessEnv,
  f: Fetch,
): Promise<Result> {
  const r = await f(`${env.MASTODON_URL!.replace(/\/$/, "")}/api/v1/statuses`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.MASTODON_TOKEN}`,
      "content-type": "application/json",
      // Same article never posts twice, even if a deploy is retried.
      "idempotency-key": url,
    },
    body: JSON.stringify({ status: composePost(a, withUtm(url, "mastodon"), 500), language: "en" }),
  });
  return { channel: "mastodon", ok: r.ok, detail: `HTTP ${r.status}` };
}

async function postTelegram(
  a: Article,
  url: string,
  env: NodeJS.ProcessEnv,
  f: Fetch,
): Promise<Result> {
  const r = await f(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chat_id: env.TELEGRAM_CHAT_ID,
      text: composePost(a, withUtm(url, "telegram"), 4000),
    }),
  });
  return { channel: "telegram", ok: r.ok, detail: `HTTP ${r.status}` };
}

export const CHANNELS = [
  { id: "bluesky", needs: ["BLUESKY_HANDLE", "BLUESKY_APP_PASSWORD"], post: postBluesky },
  { id: "mastodon", needs: ["MASTODON_URL", "MASTODON_TOKEN"], post: postMastodon },
  { id: "telegram", needs: ["TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID"], post: postTelegram },
] as const;

export function enabledChannels(env: NodeJS.ProcessEnv) {
  return CHANNELS.filter((c) => c.needs.every((k) => env[k]));
}

export async function announce(opts: {
  oldXml: string | null;
  newXml: string;
  articles: Article[];
  env: NodeJS.ProcessEnv;
  dryRun: boolean;
  all: boolean;
  fetchImpl?: Fetch;
}): Promise<{ indexnow: string[]; social: string[]; results: Result[]; notes: string[] }> {
  const f = opts.fetchImpl ?? fetch;
  const next = parseSitemap(opts.newXml);
  const prev = opts.oldXml ? parseSitemap(opts.oldXml) : null;
  const notes: string[] = [];
  if (!prev?.length)
    notes.push(
      "no usable live sitemap snapshot: submitting every URL to IndexNow, no social posts",
    );
  const { added, changed } = opts.all
    ? { added: [], changed: next.map((e) => e.loc) }
    : diffSitemaps(prev?.length ? prev : null, next);
  const indexnow = [...added, ...changed];

  const bySlug = new Map(opts.articles.map((a) => [a.slug, a]));
  let social = prev?.length && !opts.all ? added.filter(isArticleUrl) : [];
  if (social.length > MAX_SOCIAL_POSTS) {
    notes.push(
      `${social.length} new articles in one deploy (> ${MAX_SOCIAL_POSTS}): posting the newest ${MAX_SOCIAL_POSTS} only`,
    );
    social = social.slice(-MAX_SOCIAL_POSTS);
  }

  const results: Result[] = [];
  if (opts.dryRun) return { indexnow, social, results, notes: [...notes, "dry run: nothing sent"] };

  try {
    results.push(await submitIndexNow(indexnow, f));
  } catch (e) {
    results.push({ channel: "indexnow", ok: false, detail: (e as Error).message });
  }
  const channels = enabledChannels(opts.env);
  if (!channels.length) notes.push("no social channel secrets set: social posting skipped");
  for (const url of social) {
    const slug = url.replace(/\/$/, "").split("/").pop()!;
    const a = bySlug.get(slug);
    if (!a) {
      notes.push(`no article record for ${url}`);
      continue;
    }
    for (const c of channels) {
      try {
        results.push(await c.post(a, url, opts.env, f));
      } catch (e) {
        results.push({ channel: c.id, ok: false, detail: (e as Error).message });
      }
    }
  }
  return { indexnow, social, results, notes };
}

if (import.meta.main) {
  const arg = (n: string) => {
    const i = process.argv.indexOf(n);
    return i === -1 ? undefined : process.argv[i + 1];
  };
  const read = (p?: string) => {
    try {
      return p ? readFileSync(p, "utf8") : null;
    } catch {
      return null;
    }
  };
  const newXml =
    read(arg("--new") ?? join(".output", "public", "sitemap.xml")) ?? read("public/sitemap.xml");
  if (!newXml) {
    console.error("no built sitemap found");
    process.exit(1);
  }
  const articles = JSON.parse(
    readFileSync("src/generated/published-articles.json", "utf8"),
  ) as Article[];
  const out = await announce({
    oldXml: read(arg("--old")),
    newXml,
    articles,
    env: process.env,
    dryRun: process.argv.includes("--dry-run"),
    all: process.argv.includes("--all"),
  });
  console.log(`IndexNow URLs: ${out.indexnow.length}`);
  for (const u of out.indexnow.slice(0, 20)) console.log(`  ${u}`);
  console.log(`New articles for social: ${out.social.length}`);
  for (const u of out.social) console.log(`  ${u}`);
  for (const r of out.results) console.log(`${r.ok ? "✓" : "✗"} ${r.channel}: ${r.detail}`);
  for (const n of out.notes) console.log(`! ${n}`);
  // Never fail the deploy over announcements; surface failures as warnings.
  for (const r of out.results.filter((x) => !x.ok))
    console.log(`::warning::${r.channel} announce failed: ${r.detail}`);
}
