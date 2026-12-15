import { describe, expect, it } from "vitest";
import { answerQuestion } from "@/lib/chat-search";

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

  it("returns empty for a topic the site has no article about", () => {
    // Regression for the cholesterol bug: a quote-only bot must not answer with an
    // unrelated diet/diabetes article just because the query shares "food"/"eat".
    // (If a cholesterol article is ever published, this should flip to "answer".)
    const r = answerQuestion("What food shall I eat for high cholesterol");
    expect(r.kind).toBe("empty");
  });

  it("returns empty for a clearly off-topic question", () => {
    expect(answerQuestion("what car should I buy").kind).toBe("empty");
    expect(answerQuestion("how to cure cancer").kind).toBe("empty");
  });

  it("returns empty for an all-stopword / empty query", () => {
    expect(answerQuestion("the and of").kind).toBe("empty");
  });
});
