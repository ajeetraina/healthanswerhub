import type { articleOutline } from "@/lib/article-outline";
export function ArticleNavigation({
  outline,
  related,
  originalPost = false,
}: {
  outline: ReturnType<typeof articleOutline>;
  related: boolean;
  originalPost?: boolean;
}) {
  return (
    <nav aria-label="In this article">
      <strong>In this article</strong>
      <a href="#answer">At a glance</a>
      {outline.map((h) => (
        <a className={h.level === 3 ? "toc-subheading" : ""} href={`#${h.id}`} key={h.id}>
          {h.text}
        </a>
      ))}
      {originalPost && <a href="#original-post">Original post</a>}
      {related && <a href="#related">Related articles</a>}
      <a href="#sources">References</a>
      <a href="#disclaimer">Medical disclaimer</a>
    </nav>
  );
}
