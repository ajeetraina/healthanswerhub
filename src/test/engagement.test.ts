import { afterEach, describe, expect, it, vi } from "vitest";
import { buildEvent, ENGAGEMENT_EVENTS, track } from "@/lib/engagement";

type W = { zaraz?: unknown };
const w = window as unknown as W;

afterEach(() => {
  delete w.zaraz;
  vi.restoreAllMocks();
  Object.defineProperty(navigator, "doNotTrack", { value: null, configurable: true });
  Object.defineProperty(navigator, "globalPrivacyControl", {
    value: undefined,
    configurable: true,
  });
});

describe("buildEvent (allowlist)", () => {
  it("passes known events with allowed values only", () => {
    expect(buildEvent("chatbot_open")).toEqual({ name: "chatbot_open", props: {} });
    expect(buildEvent("chatbot_answer", { outcome: "no_match" })).toEqual({
      name: "chatbot_answer",
      props: { outcome: "no_match" },
    });
  });

  it("drops extra keys, so free text can never ride along", () => {
    const e = buildEvent("chatbot_answer", {
      outcome: "answered",
      question: "I have chest pain and my email is a@b.com",
      slug: "some-article",
    });
    expect(e?.props).toEqual({ outcome: "answered" });
  });

  it("rejects unknown events and values outside the closed list", () => {
    expect(buildEvent("chatbot_question_text", { text: "hi" })).toBeNull();
    expect(buildEvent("chatbot_answer", { outcome: "what are symptoms of diabetes" })).toBeNull();
    expect(buildEvent("contributor_cta_click", {})).toBeNull();
  });

  it("every allowed value is a short snake_case token (no free text in the spec)", () => {
    for (const spec of Object.values(ENGAGEMENT_EVENTS)) {
      for (const values of Object.values(spec ?? {}))
        for (const v of values as readonly string[]) expect(v).toMatch(/^[a-z_]{2,20}$/);
    }
  });
});

describe("track (sink)", () => {
  it("is a no-op when Zaraz is not on the page", () => {
    expect(() => track("chatbot_open")).not.toThrow();
  });

  it("sends only the allowlisted payload to zaraz.track", () => {
    const spy = vi.fn();
    w.zaraz = { track: spy };
    track("chatbot_article_click", { link: "source" });
    expect(spy).toHaveBeenCalledWith("chatbot_article_click", { link: "source" });
  });

  it("respects Do Not Track and Global Privacy Control", () => {
    const spy = vi.fn();
    w.zaraz = { track: spy };
    Object.defineProperty(navigator, "doNotTrack", { value: "1", configurable: true });
    track("chatbot_open");
    Object.defineProperty(navigator, "doNotTrack", { value: null, configurable: true });
    Object.defineProperty(navigator, "globalPrivacyControl", { value: true, configurable: true });
    track("chatbot_open");
    expect(spy).not.toHaveBeenCalled();
  });

  it("never throws if the sink throws", () => {
    w.zaraz = {
      track: () => {
        throw new Error("blocked");
      },
    };
    expect(() => track("contributor_cta_click", { placement: "pitch_copy" })).not.toThrow();
  });
});
