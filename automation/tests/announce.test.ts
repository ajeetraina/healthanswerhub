import { describe, expect, it } from "vitest";
import {
  announce,
  composePost,
  diffSitemaps,
  enabledChannels,
  INDEXNOW_KEY,
  MAX_SOCIAL_POSTS,
  parseSitemap,
  withUtm,
} from "../growth/announce";

const sm = (entries: [string, string][]) =>
  `<?xml version="1.0"?><urlset>${entries
    .map(([p, d]) => `<url><loc>https://healthanswerhub.com${p}</loc><lastmod>${d}</lastmod></url>`)
    .join("")}</urlset>`;

const art = (slug: string) => ({
  slug,
  title: `Title ${slug}`,
  description: "A short description of the article for readers.",
  tags: ["flu", "covid-19", "winter illness"],
});

function recorder() {
  const calls: { url: string; body: string; headers: Record<string, string> }[] = [];
  const f = (async (url: string, init: RequestInit) => {
    calls.push({ url, body: String(init.body), headers: init.headers as Record<string, string> });
    if (url.includes("createSession")) return Response.json({ accessJwt: "jwt", did: "did:x" });
    return new Response("{}", { status: url.includes("indexnow") ? 202 : 200 });
  }) as unknown as typeof fetch;
  return { calls, f };
}

describe("announce: sitemap diff", () => {
  it("finds added and lastmod-changed URLs only", () => {
    const oldE = parseSitemap(
      sm([
        ["/", "2026-12-01"],
        ["/blog/a/", "2026-12-01"],
        ["/blog/b/", "2026-12-01"],
      ]),
    );
    const newE = parseSitemap(
      sm([
        ["/", "2026-12-01"],
        ["/blog/a/", "2026-12-20"],
        ["/blog/b/", "2026-12-01"],
        ["/blog/c/", "2026-12-25"],
      ]),
    );
    expect(diffSitemaps(oldE, newE)).toEqual({
      added: ["https://healthanswerhub.com/blog/c/"],
      changed: ["https://healthanswerhub.com/blog/a/"],
    });
  });

  it("treats a missing snapshot as all-new", () => {
    const newE = parseSitemap(
      sm([
        ["/", "x"],
        ["/blog/a/", "y"],
      ]),
    );
    expect(diffSitemaps(null, newE).added).toHaveLength(2);
  });
});

describe("announce: posts", () => {
  it("fits the character limit and keeps the link", () => {
    const a = { ...art("x"), description: "word ".repeat(200).trim() };
    const url = withUtm("https://healthanswerhub.com/blog/x/", "mastodon");
    const text = composePost(a, url, 500);
    expect(text.length).toBeLessThanOrEqual(500);
    expect(text).toContain(url);
    expect(text).toContain("#flu #covid19 #winterIllness");
  });

  it("tags links with UTM parameters", () => {
    expect(withUtm("https://healthanswerhub.com/blog/x/", "telegram")).toBe(
      "https://healthanswerhub.com/blog/x/?utm_source=telegram&utm_medium=social&utm_campaign=new-article",
    );
  });

  it("enables a channel only when all its secrets are set", () => {
    expect(enabledChannels({ BLUESKY_HANDLE: "h" })).toEqual([]);
    expect(
      enabledChannels({ TELEGRAM_BOT_TOKEN: "t", TELEGRAM_CHAT_ID: "c" }).map((c) => c.id),
    ).toEqual(["telegram"]);
  });
});

describe("announce: end to end with a fake network", () => {
  const oldXml = sm([
    ["/", "2026-12-01"],
    ["/blog/a/", "2026-12-01"],
  ]);
  const newXml = sm([
    ["/", "2026-12-01"],
    ["/blog/a/", "2026-12-01"],
    ["/blog/new-one/", "2026-12-25"],
  ]);
  const env = {
    BLUESKY_HANDLE: "h",
    BLUESKY_APP_PASSWORD: "p",
    MASTODON_URL: "https://m.example/",
    MASTODON_TOKEN: "t",
    TELEGRAM_BOT_TOKEN: "b",
    TELEGRAM_CHAT_ID: "@c",
  };

  it("submits new URLs to IndexNow and posts the new article to every channel", async () => {
    const { calls, f } = recorder();
    const out = await announce({
      oldXml,
      newXml,
      articles: [art("new-one")],
      env,
      dryRun: false,
      all: false,
      fetchImpl: f,
    });
    expect(out.results.every((r) => r.ok)).toBe(true);
    const idx = JSON.parse(calls.find((c) => c.url.includes("indexnow"))!.body);
    expect(idx).toMatchObject({
      host: "healthanswerhub.com",
      key: INDEXNOW_KEY,
      urlList: ["https://healthanswerhub.com/blog/new-one/"],
    });
    expect(calls.map((c) => new URL(c.url).host)).toEqual([
      "api.indexnow.org",
      "bsky.social",
      "bsky.social",
      "m.example",
      "api.telegram.org",
    ]);
    expect(calls.find((c) => c.url.includes("m.example"))!.headers["idempotency-key"]).toBe(
      "https://healthanswerhub.com/blog/new-one/",
    );
  });

  it("posts nothing to social without a live snapshot, and nothing at all on dry run", async () => {
    const a = recorder();
    const out = await announce({
      oldXml: null,
      newXml,
      articles: [art("new-one")],
      env,
      dryRun: false,
      all: false,
      fetchImpl: a.f,
    });
    expect(out.social).toEqual([]);
    expect(a.calls.map((c) => new URL(c.url).host)).toEqual(["api.indexnow.org"]);

    const b = recorder();
    await announce({
      oldXml,
      newXml,
      articles: [art("new-one")],
      env,
      dryRun: true,
      all: false,
      fetchImpl: b.f,
    });
    expect(b.calls).toEqual([]);
  });

  it("caps social posts when a deploy adds many articles", async () => {
    const many = sm([
      ["/", "x"],
      ...Array.from({ length: 6 }, (_, i) => [`/blog/n${i}/`, "y"] as [string, string]),
    ]);
    const out = await announce({
      oldXml: sm([["/", "x"]]),
      newXml: many,
      articles: [],
      env: {},
      dryRun: true,
      all: false,
    });
    expect(out.social).toHaveLength(MAX_SOCIAL_POSTS);
    expect(out.indexnow).toHaveLength(6);
  });

  it("a failing channel is reported, not thrown", async () => {
    const f = (async (url: string) => {
      if (url.includes("telegram")) throw new Error("network down");
      return new Response("{}", { status: 200 });
    }) as unknown as typeof fetch;
    const out = await announce({
      oldXml,
      newXml,
      articles: [art("new-one")],
      env: { TELEGRAM_BOT_TOKEN: "b", TELEGRAM_CHAT_ID: "c" },
      dryRun: false,
      all: false,
      fetchImpl: f,
    });
    expect(out.results).toEqual([
      { channel: "indexnow", ok: true, detail: "HTTP 200, 1 URL(s)" },
      { channel: "telegram", ok: false, detail: "network down" },
    ]);
  });
});
