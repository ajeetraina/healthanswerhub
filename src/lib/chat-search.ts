import { publishedArticles } from "./content";
import { normalizeSearch, type Article } from "./publication";

// Conversational search over published articles. No AI/LLM and no network calls:
// everything runs client-side against the bundled published-articles.json using a
// BM25 relevance ranker plus passage extraction, so the bot can "answer" with the
// most relevant paragraph (or FAQ answer) drawn straight from an approved article.

const STOPWORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "but",
  "by",
  "can",
  "do",
  "does",
  "for",
  "from",
  "had",
  "has",
  "have",
  "how",
  "i",
  "in",
  "is",
  "it",
  "its",
  "my",
  "of",
  "on",
  "or",
  "s",
  "so",
  "that",
  "the",
  "their",
  "them",
  "then",
  "there",
  "these",
  "they",
  "this",
  "to",
  "was",
  "were",
  "what",
  "when",
  "where",
  "which",
  "who",
  "why",
  "will",
  "with",
  "you",
  "your",
]);

function tokenize(text: string): string[] {
  return normalizeSearch(text)
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

// Strip markdown so an extracted passage reads as plain prose in the chat bubble.
function stripMarkdown(text: string): string {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "") // images
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1") // links -> link text
    .replace(/[*_`>#]/g, "")
    .replace(/\|/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

type Passage = {
  heading: string;
  isQuestion: boolean;
  text: string;
  tokens: string[];
};

// Split an article body into heading-scoped passages. FAQ `###` questions become
// question-labelled passages so the bot can quote the matching Q&A directly.
function extractPassages(body: string): Passage[] {
  const passages: Passage[] = [];
  let heading = "";
  let isQuestion = false;
  for (const raw of body.split(/\n{2,}/)) {
    const block = raw.trim();
    if (!block) continue;
    const headingMatch = block.match(/^#{1,6}\s+(.*)$/);
    if (headingMatch && !block.includes("\n")) {
      heading = stripMarkdown(headingMatch[1] ?? "");
      isQuestion = heading.endsWith("?");
      continue;
    }
    const text = stripMarkdown(block);
    if (text.length < 40) continue; // skip stray fragments / short list rows
    passages.push({ heading, isQuestion, text, tokens: tokenize(`${heading} ${text}`) });
  }
  return passages;
}

type IndexedArticle = {
  article: Article;
  titleTokens: Set<string>;
  docTokens: string[];
  tf: Map<string, number>;
  length: number;
  passages: Passage[];
};

const K1 = 1.5;
const B = 0.75;
const TITLE_BOOST = 2.5;

// Built once at module load (35 small docs) and reused for every query.
const index: IndexedArticle[] = publishedArticles.map((article) => {
  const docTokens = tokenize(`${article.description} ${article.tags.join(" ")} ${article.body}`);
  const tf = new Map<string, number>();
  for (const t of docTokens) tf.set(t, (tf.get(t) ?? 0) + 1);
  return {
    article,
    titleTokens: new Set(tokenize(article.title)),
    docTokens,
    tf,
    length: docTokens.length || 1,
    passages: extractPassages(article.body),
  };
});

const avgLength = index.reduce((sum, d) => sum + d.length, 0) / Math.max(index.length, 1) || 1;

const df = new Map<string, number>();
for (const d of index) {
  for (const term of new Set(d.docTokens)) df.set(term, (df.get(term) ?? 0) + 1);
}

function idf(term: string): number {
  const n = df.get(term) ?? 0;
  // BM25 idf, floored at a small positive value so common-but-present terms still count.
  return Math.max(0.05, Math.log(1 + (index.length - n + 0.5) / (n + 0.5)));
}

function scoreArticle(doc: IndexedArticle, queryTerms: string[]): number {
  let score = 0;
  for (const term of queryTerms) {
    const tf = doc.tf.get(term) ?? 0;
    if (tf > 0) {
      const denom = tf + K1 * (1 - B + (B * doc.length) / avgLength);
      score += idf(term) * ((tf * (K1 + 1)) / denom);
    }
    if (doc.titleTokens.has(term)) score += TITLE_BOOST * idf(term);
  }
  return score;
}

function bestPassage(doc: IndexedArticle, queryTerms: string[]): Passage | null {
  const terms = new Set(queryTerms);
  let best: Passage | null = null;
  let bestScore = 0;
  for (const passage of doc.passages) {
    let hits = 0;
    let coverage = 0;
    const seen = new Set<string>();
    for (const t of passage.tokens) {
      if (terms.has(t)) {
        hits += idf(t);
        if (!seen.has(t)) {
          seen.add(t);
          coverage += 1;
        }
      }
    }
    // Favour passages covering more distinct query terms; gently prefer question (FAQ) blocks.
    const s = hits * (1 + coverage) * (passage.isQuestion ? 1.15 : 1);
    if (s > bestScore) {
      bestScore = s;
      best = passage;
    }
  }
  return bestScore > 0 ? best : null;
}

export type ChatSource = {
  title: string;
  slug: string;
  heading: string;
};

export type ChatResult =
  | {
      kind: "answer";
      answer: string;
      source: ChatSource;
      related: { title: string; slug: string }[];
    }
  | { kind: "greeting" }
  | { kind: "empty"; query: string };

// Greeting / small-talk words. A message made up only of these (plus stopwords)
// gets a friendly nudge instead of a "no article found" message.
const GREETINGS = new Set([
  "hi",
  "hello",
  "hey",
  "heya",
  "hiya",
  "howdy",
  "yo",
  "hola",
  "namaste",
  "greetings",
  "sup",
  "thanks",
  "thank",
  "thankyou",
  "thx",
  "ty",
  "cheers",
  "please",
  "ok",
  "okay",
  "good",
  "morning",
  "afternoon",
  "evening",
  "night",
  "bye",
  "goodbye",
  "doing",
  "up",
]);

function isSmallTalk(query: string): boolean {
  const words = query
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return false;
  return (
    words.some((w) => GREETINGS.has(w)) && words.every((w) => GREETINGS.has(w) || STOPWORDS.has(w))
  );
}

const MAX_ANSWER = 480;

function trimToSentence(text: string, max: number): string {
  if (text.length <= max) return text;
  const slice = text.slice(0, max);
  const lastStop = Math.max(slice.lastIndexOf(". "), slice.lastIndexOf("? "));
  return (lastStop > max * 0.5 ? slice.slice(0, lastStop + 1) : slice.trimEnd()) + " …";
}

export function answerQuestion(query: string): ChatResult {
  if (isSmallTalk(query)) return { kind: "greeting" };
  const queryTerms = tokenize(query);
  if (!queryTerms.length) return { kind: "empty", query: query.trim() };

  const ranked = index
    .map((doc) => ({ doc, score: scoreArticle(doc, queryTerms) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);

  if (!ranked.length) return { kind: "empty", query: query.trim() };

  const top = ranked[0]!;
  const passage = bestPassage(top.doc, queryTerms);
  const article = top.doc.article;

  // Fall back to the article description if no single passage matched well.
  const answerText = passage
    ? trimToSentence(
        passage.isQuestion && passage.heading ? `${passage.heading} ${passage.text}` : passage.text,
        MAX_ANSWER,
      )
    : trimToSentence(article.description, MAX_ANSWER);

  return {
    kind: "answer",
    answer: answerText,
    source: {
      title: article.title,
      slug: article.slug,
      heading: passage && !passage.isQuestion ? passage.heading : "",
    },
    related: ranked
      .slice(1, 4)
      .map((r) => ({ title: r.doc.article.title, slug: r.doc.article.slug })),
  };
}
