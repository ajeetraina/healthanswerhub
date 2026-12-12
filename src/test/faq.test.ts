import { describe, it, expect } from "vitest";
import { faqItems, faqPageSchema } from "@/lib/faq";

const body = `Intro paragraph.

## Some other section

Not a FAQ.

## Frequently asked questions

### Why do I cough at night?

Lying down lets mucus pool. See [the NHS](https://www.nhs.uk/symptoms/cough/) for more.

### Is it serious?

**Usually not.** It can last a few weeks.

## References

Ignore me.
`;

describe("faqItems", () => {
  it("extracts questions and plain-text answers from the FAQ section", () => {
    const items = faqItems(body);
    expect(items).toHaveLength(2);
    expect(items[0].question).toBe("Why do I cough at night?");
    expect(items[0].answer).toBe("Lying down lets mucus pool. See the NHS for more.");
    expect(items[1].answer).toBe("Usually not. It can last a few weeks.");
  });

  it("stops at the next H2 and ignores earlier sections", () => {
    expect(faqItems(body).some((i) => i.answer.includes("Ignore me"))).toBe(false);
  });

  it("returns [] when there is no FAQ section", () => {
    expect(faqItems("## Overview\n\nNo questions here.")).toEqual([]);
  });
});

describe("faqPageSchema", () => {
  it("builds a valid FAQPage object", () => {
    const schema = faqPageSchema(body) as {
      "@type": string;
      mainEntity: { "@type": string; name: string; acceptedAnswer: { text: string } }[];
    };
    expect(schema["@type"]).toBe("FAQPage");
    expect(schema.mainEntity).toHaveLength(2);
    expect(schema.mainEntity[0]["@type"]).toBe("Question");
    expect(schema.mainEntity[0].acceptedAnswer.text).toContain("mucus");
  });

  it("returns null when there are no FAQs", () => {
    expect(faqPageSchema("No faq here")).toBeNull();
  });
});
