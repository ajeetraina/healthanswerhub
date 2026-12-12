/**
 * Extracts a FAQ list from an article's markdown body so the blog route can emit
 * schema.org FAQPage structured data. The authoring template writes FAQs as a
 * "## Frequently asked questions" section with each question as an `### heading`
 * followed by its answer paragraph(s). No markdown dependency: we parse the few
 * constructs the template uses and strip inline formatting to plain text.
 */

/** Strip inline markdown (links, bold/italic, code) down to readable plain text. */
function stripInline(text: string): string {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "") // images
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1") // links -> link text
    .replace(/[*_~`]/g, "") // emphasis / code markers
    .replace(/\s+/g, " ")
    .trim();
}

export interface FaqItem {
  question: string;
  answer: string;
}

/**
 * Parse the "Frequently asked questions" (or "FAQ"/"FAQs") section of a markdown
 * body. Returns [] when the article has no such section.
 */
export function faqItems(body: string): FaqItem[] {
  const lines = body.split("\n");
  const start = lines.findIndex((l) => /^##\s+(frequently asked questions|faqs?)\b/i.test(l));
  if (start === -1) return [];

  const items: FaqItem[] = [];
  let question: string | null = null;
  let answer: string[] = [];

  const flush = () => {
    if (question) {
      const a = stripInline(answer.join(" "));
      if (a) items.push({ question, answer: a });
    }
    question = null;
    answer = [];
  };

  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (/^##\s+/.test(line) && !/^###/.test(line)) break; // next H2 ends the section
    const h3 = line.match(/^###\s+(.*)$/);
    if (h3) {
      flush();
      question = stripInline(h3[1]);
    } else if (question) {
      answer.push(line);
    }
  }
  flush();
  return items;
}

/** Build a schema.org FAQPage object, or null when there are no FAQs. */
export function faqPageSchema(body: string): object | null {
  const items = faqItems(body);
  if (!items.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
