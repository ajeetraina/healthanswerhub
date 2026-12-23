/**
 * Deterministic fallbacks that keep the daily run publishing when a model step
 * flakes (run 51036010559: research agent blocked by robots.txt -> no evidence).
 * No network: MedlinePlus is exercised through an injected fetch.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CATEGORIES, REPO_ROOT } from "../scripts/policy";
import {
  medlinePlusEvidence,
  parseMedlinePlus,
  selectCandidates,
  toSlug,
  validEvidence,
  type Candidate,
} from "../scripts/topic-fallback";

const backlog = JSON.parse(
  readFileSync(join(REPO_ROOT, "automation", "config", "topic-backlog.json"), "utf8"),
) as Candidate[];

const summary = (topic: string) =>
  `&lt;p&gt;${topic} is a common condition that affects many adults around the world.&lt;/p&gt;` +
  `&lt;p&gt;Healthy habits such as regular activity and a balanced diet can lower your risk.&lt;/p&gt;`;
const doc = (url: string, title: string) =>
  `<document rank="0" url="${url}"><content name="title">${title}</content>` +
  `<content name="FullSummary">${summary(title)}</content></document>`;
const xml = (...docs: string[]) =>
  `<nlmSearchResult><list>${docs.join("")}</list></nlmSearchResult>`;
const fakeFetch = (body: string) =>
  (async () => new Response(body, { status: 200 })) as unknown as typeof fetch;

describe("topic backlog", () => {
  it("every backlog topic maps to a real site category and has a slug", () => {
    expect(backlog.length).toBeGreaterThanOrEqual(20);
    for (const t of backlog) {
      expect(CATEGORIES).toContain(t.category);
      expect(toSlug(t.title ?? "")).not.toBe("");
    }
  });
});

describe("selectCandidates", () => {
  it("falls back to the backlog when discovery produced nothing", () => {
    const pool = selectCandidates([], backlog, new Set());
    expect(pool[0]).toEqual(backlog[0]);
  });
  it("ranks discovered (low risk first) before backlog, skips published/unmapped/dupes", () => {
    const discovered: Candidate[] = [
      { title: "High risk topic", category: "nutrition", medicalRisk: "high" },
      { title: "Low risk topic", category: "nutrition", medicalRisk: "low" },
      { title: "Bad category", category: "sports" },
      { title: "Already live", category: "diabetes" },
    ];
    const pool = selectCandidates(
      discovered,
      [{ title: "Low risk topic", category: "nutrition" }, ...backlog],
      new Set(["already-live"]),
    );
    expect(pool.map((c) => c.title).slice(0, 3)).toEqual([
      "Low risk topic",
      "High risk topic",
      backlog[0].title,
    ]);
  });
});

describe("MedlinePlus evidence fallback", () => {
  it("parses wsearch XML, decoding entities and stripping highlight markup", () => {
    const docs = parseMedlinePlus(
      xml(
        doc("https://medlineplus.gov/asthma.html", '&lt;span class="qt0"&gt;Asthma&lt;/span&gt;'),
      ),
    );
    expect(docs).toHaveLength(1);
    expect(docs[0].title).toBe("Asthma");
    expect(docs[0].summary).not.toMatch(/[<>]/);
  });
  it("builds a valid >=2-source dossier from relevant pages only", async () => {
    const ev = await medlinePlusEvidence(
      "asthma-guide",
      { title: "Asthma symptoms and management", primaryKeyword: "asthma" },
      "respiratory-health",
      fakeFetch(
        xml(
          doc("https://medlineplus.gov/veterans.html", "Veterans Health"),
          doc("https://medlineplus.gov/asthma.html", "Asthma"),
          doc("https://medlineplus.gov/asthmainchildren.html", "Asthma in Children"),
        ),
      ),
    );
    expect(validEvidence(ev)).toBe(true);
    expect(ev?.topicSlug).toBe("asthma-guide");
    expect(ev?.sources.map((s) => s.url)).not.toContain("https://medlineplus.gov/veterans.html");
  });
  it("returns null (try next topic) when fewer than 2 relevant pages exist", async () => {
    const ev = await medlinePlusEvidence(
      "x",
      { title: "Asthma", primaryKeyword: "asthma" },
      "respiratory-health",
      fakeFetch(xml(doc("https://medlineplus.gov/asthma.html", "Asthma"))),
    );
    expect(ev).toBeNull();
  });
  it("returns null on network failure instead of throwing", async () => {
    const failing = (async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    expect(
      await medlinePlusEvidence("x", { title: "Asthma" }, "respiratory-health", failing),
    ).toBeNull();
  });
});
