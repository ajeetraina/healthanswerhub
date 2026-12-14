/**
 * Offline tests for the WHO monitor: RSS parsing, page text extraction, the
 * deterministic gates and the fail-closed verification pass. No network.
 */
import { describe, expect, it } from "vitest";
import {
  idFromUrl,
  loadFeed,
  NEWS_API_URL,
  parseJsonObject,
  parseNewsApi,
  parseRss,
  processItem,
  stripWrappingQuotes,
  type Deps,
} from "../scripts/who-monitor";
import {
  checkSummary,
  htmlToText,
  normalize,
  sanitizeProse,
  type DraftSummary,
} from "../scripts/who-validate";
import { isPublishableWhoUpdate } from "../../src/lib/who-updates";

const URL = "https://www.who.int/news/item/12-05-2026-who-launches-revamped-shake-package";

const PAGE = `<!doctype html><html><head><script>var x = "ignore me";</script><style>.a{}</style></head>
<body><nav>Home Newsroom Menu</nav><main><article>
<h1>WHO launches revamped SHAKE package to help reduce salt intake</h1>
<p>Today, the World Health Organization (WHO) releases the second edition of SHAKE the salt habit, a technical package for sodium reduction.</p>
<p>Globally, average sodium intake is estimated to be more than twice the WHO recommended limit of 2000 mg per day (equivalent to 5 g of salt or about one teaspoon), contributing to 1.7 million deaths in 2023.</p>
<p>High levels of sodium are embedded in processed, packaged foods and often street food high in salt.</p>
<p>The world remains off track to meet the global sodium reduction target of reduction by 30% by 2030.</p>
<p>Currently only 28% of the world population live in countries with mandatory sodium reduction policies.</p>
<p>${"WHO supports countries to strengthen food environments and protect people from excess salt. ".repeat(8)}</p>
</article></main><footer>Privacy Contact</footer></body></html>`;

const GOOD: DraftSummary = {
  relevant: true,
  topic: "Nutrition",
  summary:
    "WHO has released the second edition of SHAKE the salt habit, a technical package to help countries cut sodium. WHO says people around the world eat more than twice its recommended limit of 2000 mg of sodium a day. Too much salt contributed to 1.7 million deaths in 2023. Only 28% of people live in countries with mandatory sodium reduction policies, and the world is off track for the 30% reduction target by 2030.",
  keyPoints: [
    {
      text: "Average sodium intake is more than twice WHO's limit of 2000 mg a day.",
      evidence:
        "Globally, average sodium intake is estimated to be more than twice the WHO recommended limit of 2000 mg per day (equivalent to 5 g of salt or about one teaspoon), contributing to 1.7 million deaths in 2023.",
    },
    {
      text: "Only 28% of people live in countries with mandatory sodium reduction policies.",
      evidence:
        "Currently only 28% of the world population live in countries with mandatory sodium reduction policies.",
    },
    {
      text: "Much of the salt people eat is already in processed, packaged foods and street food.",
      evidence:
        "High levels of sodium are embedded in processed, packaged foods and often street food high in salt.",
    },
  ],
};

const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o));
const source = htmlToText(PAGE);

function deps(draft: DraftSummary, verify?: (n: number) => boolean): Deps {
  let call = 0;
  return {
    today: "2026-12-14",
    fetchText: async () => PAGE,
    model: async (_system, user) => {
      call++;
      if (call === 1) return "Here you go:\n" + JSON.stringify(draft);
      const n = (user.split("STATEMENTS:\n")[1] ?? "").split("\n").filter(Boolean).length;
      return JSON.stringify({
        results: Array.from({ length: n }, (_, index) => ({
          index,
          supported: verify ? verify(index) : true,
        })),
      });
    },
  };
}

const item = {
  title: "WHO launches revamped SHAKE package",
  url: URL,
  date: "2026-05-12",
  description: "",
};

describe("WHO feed and page parsing", () => {
  it("parses RSS items with CDATA and entities", () => {
    const xml = `<rss><channel><item><title><![CDATA[Salt &amp; health]]></title><link>${URL}</link><pubDate>Tue, 12 May 2026 09:00:00 GMT</pubDate><description><![CDATA[<p>Short</p>]]></description></item><item><title>No date</title><link>${URL}</link></item></channel></rss>`;
    const items = parseRss(xml);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      title: "Salt & health",
      url: URL,
      date: "2026-05-12",
      description: "Short",
    });
  });
  it("parses the WHO newsroom API and falls back to RSS", async () => {
    const api = JSON.stringify({
      value: [
        {
          Title: "Malaria gains under pressure",
          ItemDefaultUrl: "/09-12-2026-malaria-gains",
          PublicationDateAndTime: "2026-12-09T08:46:59Z",
        },
        { Title: "No date", ItemDefaultUrl: "/x" },
      ],
    });
    expect(parseNewsApi(api)).toEqual([
      {
        title: "Malaria gains under pressure",
        url: "https://www.who.int/news/item/09-12-2026-malaria-gains",
        date: "2026-12-09",
        description: "",
      },
    ]);
    const viaApi = await loadFeed(async () => api);
    expect(viaApi.source).toBe("WHO newsroom API");
    const rss = `<rss><item><title>T</title><link>${URL}</link><pubDate>Tue, 12 May 2026 09:00:00 GMT</pubDate></item></rss>`;
    const viaRss = await loadFeed(async (u) => {
      if (u === NEWS_API_URL) throw new Error("HTTP 500");
      return rss;
    });
    expect(viaRss).toMatchObject({ source: "WHO RSS", items: [{ title: "T" }] });
  });
  it("extracts article text and drops scripts and navigation", () => {
    expect(source).toContain("SHAKE the salt habit");
    expect(source).not.toContain("ignore me");
    expect(source).not.toContain("Privacy Contact");
  });
  it("builds stable ids from WHO URLs", () => {
    expect(idFromUrl(URL)).toBe("12-05-2026-who-launches-revamped-shake-package");
  });
  it("removes an extra pair of quotes around copied evidence only", () => {
    expect(stripWrappingQuotes('"This report shows that progress has slowed."')).toBe(
      "This report shows that progress has slowed.",
    );
    expect(stripWrappingQuotes('"It works," she says.')).toBe('"It works," she says.');
    expect(stripWrappingQuotes('"A," she said, "B."')).toBe('"A," she said, "B."');
  });
  it("reads JSON wrapped in extra model text", () => {
    expect(parseJsonObject<{ a: number }>('sure! {"a": 1} done')).toEqual({ a: 1 });
    expect(() => parseJsonObject("no json")).toThrow();
  });
});

describe("deterministic WHO summary gates", () => {
  it("passes a faithful summary", () => {
    const failed = checkSummary(GOOD, source, URL).filter((g) => !g.passed);
    expect(failed, JSON.stringify(failed)).toHaveLength(0);
  });
  it("rejects evidence that is not on the page word for word", () => {
    const d = clone(GOOD);
    d.keyPoints[0]!.evidence =
      "Average sodium intake is three times the WHO limit everywhere in the world.";
    expect(checkSummary(d, source, URL).find((g) => g.id === "kp0_evidence_verbatim")?.passed).toBe(
      false,
    );
  });
  it("rejects a number that is not on the WHO page", () => {
    const d = clone(GOOD);
    d.summary = d.summary.replace("1.7 million", "2.4 million");
    expect(
      checkSummary(d, source, URL).find((g) => g.id === "summary_numbers_on_page")?.passed,
    ).toBe(false);
  });
  it("rejects a key point whose number differs from its evidence", () => {
    const d = clone(GOOD);
    d.keyPoints[1]!.text = "Only 38% of people live in countries with mandatory policies.";
    expect(
      checkSummary(d, source, URL).find((g) => g.id === "kp1_numbers_match_evidence")?.passed,
    ).toBe(false);
  });
  it("rejects dosing advice, endorsement claims and non-WHO sources", () => {
    const d = clone(GOOD);
    d.summary += " You should take 500 mg tablets daily, and WHO endorses this site.";
    const failed = checkSummary(d, source, "https://example.com/who")
      .filter((g) => !g.passed)
      .map((g) => g.id);
    expect(failed).toContain("source_is_who");
    expect(failed.some((id) => id.includes("medical_instructions"))).toBe(true);
    expect(failed.some((id) => id.includes("endorsement"))).toBe(true);
  });
  it("rejects items the model marks as not relevant", () => {
    const d = clone(GOOD);
    d.relevant = false;
    expect(checkSummary(d, source, URL).find((g) => g.id === "relevant_to_readers")?.passed).toBe(
      false,
    );
  });
  it("matches WHO pages with inline links and space-separated thousands", () => {
    const html = `<main><article><p>${"Context sentence for length. ".repeat(40)}</p><p>In 2025, an estimated 287 million malaria cases and 634\u00a0000 deaths occurred globally.</p><p>Improvements in water, sanitation and hygiene (<a href="/wash">WASH</a>) are estimated to have saved 3.8 million lives globally since 2000.</p></article></main>`;
    const text = htmlToText(html);
    const d = clone(GOOD);
    d.summary =
      "WHO reports that malaria remains a major global problem. In 2025 there were an estimated 287 million malaria cases and 634,000 deaths worldwide. Better water, sanitation and hygiene have saved an estimated 3.8 million lives since 2000, but progress is uneven and the most vulnerable people still carry the greatest burden.";
    d.keyPoints = [
      {
        text: "There were 634,000 malaria deaths in 2025.",
        evidence:
          "In 2025, an estimated 287 million malaria cases and 634 000 deaths occurred globally.",
      },
      {
        text: "Better water, sanitation and hygiene saved 3.8 million lives since 2000.",
        evidence:
          "Improvements in water, sanitation and hygiene (WASH) are estimated to have saved 3.8 million lives globally since 2000.",
      },
    ];
    const failed = checkSummary(d, text, URL).filter((g) => !g.passed);
    expect(failed, JSON.stringify(failed)).toHaveLength(0);
  });
  it("normalises quotes and dashes, and removes em dashes from prose", () => {
    expect(normalize("WHO’s  limit – 5")).toBe("who's limit - 5");
    expect(sanitizeProse("Salt — too much")).toBe("Salt, too much");
    expect(sanitizeProse("5–10 g")).toBe("5 to 10 g");
  });
});

describe("processItem (fail-closed)", () => {
  it("publishes when every gate and the verification pass succeed", async () => {
    const { outcome, record } = await processItem(item, deps(GOOD));
    expect(outcome.decision, JSON.stringify(outcome)).toBe("published");
    expect(record && isPublishableWhoUpdate(record)).toBe(true);
    expect(record?.checkedDate).toBe("2026-12-14");
  });
  it("skips when the verification pass marks any statement unsupported", async () => {
    const { outcome, record } = await processItem(
      item,
      deps(GOOD, (i) => i !== 1),
    );
    expect(outcome.decision).toBe("skipped");
    expect(outcome.reason).toBe("verification pass failed");
    expect(record).toBeUndefined();
  });
  it("skips when the verifier leaves a statement out", async () => {
    const d = deps(GOOD);
    const model = d.model;
    let n = 0;
    d.model = async (s, u) =>
      ++n === 2 ? JSON.stringify({ results: [{ index: 0, supported: true }] }) : model(s, u);
    expect((await processItem(item, d)).outcome.decision).toBe("skipped");
  });
  it("skips non-WHO links without calling the model", async () => {
    const d = deps(GOOD);
    d.model = async () => {
      throw new Error("should not be called");
    };
    const { outcome } = await processItem({ ...item, url: "https://example.com/x" }, d);
    expect(outcome.decision).toBe("skipped");
  });
});
