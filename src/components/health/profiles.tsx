import { Link } from "@tanstack/react-router";
import { contributors, type Contributor } from "@/lib/contributors";
import { publishedArticles } from "@/lib/content";
export function Profiles({
  reviewer = false,
  profile,
}: {
  reviewer?: boolean;
  profile?: Contributor;
}) {
  const list = contributors.filter(
    (c) => !reviewer || (c.medicalReviewer && c.verified && c.kind === "Person"),
  );
  return (
    <main className="site-width page-main">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>{reviewer ? "Medical reviewers" : "Contributors"}</span>
      </nav>
      <h1>{profile?.name ?? (reviewer ? "Medical reviewers" : "Our contributors")}</h1>
      {profile ? (
        <>
          <p className="page-lead">{profile.bio}</p>
          {profile.qualifications.length > 0 && (
            <ul>
              {profile.qualifications.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          )}
          <h2>Published articles</h2>
          <div className="question-grid">
            {publishedArticles
              .filter(
                (a) =>
                  a.author === profile.name || (reviewer && a.medicalReviewer === profile.name),
              )
              .map((a) => (
                <Link key={a.slug} to="/blog/$slug" params={{ slug: a.slug }}>
                  {a.title}
                </Link>
              ))}
          </div>
        </>
      ) : (
        <>
          <div className="question-grid">
            {list.map((c) =>
              reviewer ? (
                <Link key={c.slug} to="/medical-reviewers/$slug" params={{ slug: c.slug }}>
                  {c.name}
                </Link>
              ) : (
                <Link key={c.slug} to="/authors/$slug" params={{ slug: c.slug }}>
                  {c.name}
                </Link>
              ),
            )}
          </div>
          {list.length === 0 && <p>No verified medical reviewer profiles are published.</p>}
        </>
      )}
      <div className="notice">
        Editorial authorship is not medical review.{" "}
        <Link to="/medical-review-policy">Read our medical review policy.</Link>
      </div>
    </main>
  );
}
