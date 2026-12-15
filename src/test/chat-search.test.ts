import { describe, expect, it } from "vitest";
import { answerQuestion } from "@/lib/chat-search";
import { searchContent } from "@/lib/content";

describe("search category filter", () => {
  // Regression: the dropdown lists sections (conditions/symptoms/tests/…), but the
  // filter used to compare against an article's `category` field (diabetes/…), so
  // every specific category returned 0 results. Each section must now resolve to
  // its real content.
  it.each(["conditions", "symptoms", "tests", "treatments", "questions", "blog"])(
    "returns published content when browsing the %s category",
    (category) => {
      expect(searchContent("", category).length).toBeGreaterThanOrEqual(2);
    },
  );

  it("still scopes a query within the selected section", () => {
    const treatments = searchContent("blood pressure", "treatments");
    expect(treatments.length).toBeGreaterThan(0);
    expect(treatments.every((a) => /treatment|healthcare-options/.test(a.slug))).toBe(true);
  });
});

describe("chatbot conversational search", () => {
  it("greets small talk instead of searching", () => {
    expect(answerQuestion("hi there").kind).toBe("greeting");
    expect(answerQuestion("hello").kind).toBe("greeting");
  });

  it("answers an on-topic health question from a relevant article", () => {
    const r = answerQuestion("thyroid treatment");
    expect(r.kind).toBe("answer");
    if (r.kind === "answer") {
      expect(r.source.title.toLowerCase()).toMatch(/thyroid/);
      expect(r.answer.length).toBeGreaterThan(0);
    }
  });

  it("still answers conversational phrasing (filler words ignored)", () => {
    // Regression: "tell"/"me"/"about" are filler, not the topic — the guard must
    // not treat them as the distinctive term and reject the diabetes article.
    const r = answerQuestion("Tell me about diabetes");
    expect(r.kind).toBe("answer");
    if (r.kind === "answer") expect(r.source.title.toLowerCase()).toMatch(/diabetes/);
  });

  it("answers cholesterol questions from the published cholesterol content", () => {
    // Earlier this returned "empty" (no cholesterol article existed); the
    // cholesterol cluster is now published, so the guard must surface it.
    const r = answerQuestion("What food shall I eat for high cholesterol");
    expect(r.kind).toBe("answer");
    if (r.kind === "answer") expect(r.source.title.toLowerCase()).toMatch(/cholesterol|heart|diet/);
  });

  it("returns empty for a clearly off-topic question", () => {
    // The guard must still reject topics the site has no article about.
    expect(answerQuestion("what car should I buy").kind).toBe("empty");
    expect(answerQuestion("how to cure cancer").kind).toBe("empty");
  });

  it("returns empty for an all-stopword / empty query", () => {
    expect(answerQuestion("the and of").kind).toBe("empty");
  });
});
