import { slugify } from "./site";
export function articleOutline(body: string) {
  const used = new Map<string, number>();
  return [...body.matchAll(/^(#{2,3})\s+(.+?)\s*#*$/gm)].map((match) => {
    const text = (match[2] ?? "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "");
    const base = slugify(text) || "section";
    const count = used.get(base) ?? 0;
    used.set(base, count + 1);
    return { text, id: count ? `${base}-${count}` : base, level: (match[1] ?? "##").length };
  });
}
export function directAnswer(body: string) {
  return (
    body
      .split(/\n\s*\n/)
      .find((p) => p.trim() && !p.startsWith("#"))
      ?.trim() ?? ""
  );
}
export function keyTakeaways(body: string) {
  const match = body.match(/^##\s+Key takeaways[^\n]*\n([\s\S]*?)(?=^##\s|(?![\s\S]))/im);
  if (match?.[1]?.trim()) return match[1].trim();
  const paragraph = directAnswer(body);
  const sentences = paragraph.match(/[^.!?]+[.!?]+(?:\s|$)/g) ?? [];
  return sentences
    .slice(0, 3)
    .map((s) => `- ${s.trim()}`)
    .join("\n");
}
