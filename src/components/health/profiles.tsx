import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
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
          <div className="contributor-grid">
            {list.map((c) => {
              const count = publishedArticles.filter((a) =>
                reviewer ? a.medicalReviewer === c.name : a.author === c.name,
              ).length;
              const card = (
                <>
                  <span className="contributor-name">{c.name}</span>
                  <span className="contributor-kind">
                    {c.kind === "Organization" ? "Editorial byline" : "Contributor"}
                  </span>
                  <span className="contributor-bio">{c.bio}</span>
                  <span className="contributor-meta">
                    {count} published article{count === 1 ? "" : "s"}
                  </span>
                  <span className="contributor-cta">
                    View profile <ArrowRight size={14} />
                  </span>
                </>
              );
              return reviewer ? (
                <Link
                  key={c.slug}
                  className="contributor-card"
                  to="/medical-reviewers/$slug"
                  params={{ slug: c.slug }}
                >
                  {card}
                </Link>
              ) : (
                <Link
                  key={c.slug}
                  className="contributor-card"
                  to="/authors/$slug"
                  params={{ slug: c.slug }}
                >
                  {card}
                </Link>
              );
            })}
          </div>
          {list.length === 0 && (
            <p className="contributor-note">
              No verified medical reviewer profiles are published yet.
            </p>
          )}
          {!reviewer && (
            <p className="contributor-note">
              We currently publish under an editorial byline. Named author and medical
              reviewer profiles will appear here as they are verified.
            </p>
          )}
        </>
      )}
      <div className="notice">
        Editorial authorship is not medical review.{" "}
        <Link to="/medical-review-policy">Read our medical review policy.</Link>
      </div>
    </main>
  );
}
