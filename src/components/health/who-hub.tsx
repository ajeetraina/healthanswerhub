import { Link } from "@tanstack/react-router";
import { ArrowRight, ExternalLink, ShieldCheck } from "lucide-react";
import whoUpdatesJson from "../../generated/who-updates.json";
import { publishedArticles } from "@/lib/content";
import { conditionTitles } from "@/lib/collections";
import { isPublishableWhoUpdate, sortWhoUpdates, type WhoUpdate } from "@/lib/who-updates";
import { Breadcrumb } from "./pages";

// Generated at build time from content/who-updates.json. Only publishable records.
const whoUpdates = sortWhoUpdates((whoUpdatesJson as WhoUpdate[]).filter(isPublishableWhoUpdate));

const whoGuides = publishedArticles
  .filter((a) => a.slug.startsWith("who-") || a.tags.includes("who guidelines"))
  .sort((a, b) =>
    (b.updatedDate || b.publishedDate).localeCompare(a.updatedDate || a.publishedDate),
  );

function formatDate(value: string) {
  const d = new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "numeric" });
}

const SHOWN_UPDATES = 20;

export function WhoHubPage() {
  return (
    <main className="site-width page-main who-hub" id="main-content">
      <Breadcrumb title="WHO guidelines and updates" />
      <span className="eyebrow">GLOBAL HEALTH</span>
      <h1>WHO Guidelines and Updates, Explained</h1>
      <p className="page-lead">
        The World Health Organization (WHO) sets global advice on nutrition, physical activity,
        disease prevention and more. This page brings together our plain-English guides to WHO
        recommendations and short summaries of recent WHO announcements, each linked to the original
        source.
      </p>

      <div className="notice who-independence">
        <strong>Independent publication.</strong> HealthAnswerHub is not affiliated with, and is not
        endorsed by, the World Health Organization. We summarise WHO&apos;s public information and
        link to the original page so you can read the full details. Our summaries are for general
        education and do not replace advice from a qualified health professional.
      </div>

      <section className="who-section" aria-labelledby="who-about">
        <h2 id="who-about">About the World Health Organization</h2>
        <p>
          WHO is the United Nations agency for health. It was founded in 1948 and is based in
          Geneva, Switzerland. Its 194 Member States use WHO guidance to shape national health
          policies.
        </p>
        <p>
          WHO publishes evidence-based guidelines (for example on sugar, salt and physical
          activity), fact sheets on common conditions, and news about outbreaks, campaigns and
          global health reports. National health authorities often adapt this advice to local needs,
          so your own country&apos;s guidance may differ slightly.
        </p>
      </section>

      {whoGuides.length > 0 && (
        <section className="who-section" aria-labelledby="who-guides">
          <h2 id="who-guides">Our guides to WHO recommendations</h2>
          <div className="blog-grid">
            {whoGuides.map((article) => (
              <Link
                className="blog-card"
                key={article.slug}
                to="/blog/$slug"
                params={{ slug: article.slug }}
              >
                <div className="blog-card-media">
                  <img
                    src={article.featuredImage}
                    alt={article.featuredImageAlt}
                    width={1200}
                    height={800}
                    loading="lazy"
                  />
                  <span className="image-label">
                    {conditionTitles[article.category] ?? article.category.replaceAll("-", " ")}
                  </span>
                </div>
                <div className="blog-card-body">
                  <h3>{article.title}</h3>
                  <p>{article.description}</p>
                  <span className="guide-link">
                    Read guide <ArrowRight size={16} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="who-section" aria-labelledby="who-latest">
        <h2 id="who-latest">Latest WHO announcements</h2>
        {whoUpdates.length === 0 ? (
          <p className="who-empty">
            Summaries of new WHO announcements will appear here after our daily check. In the
            meantime, you can read WHO&apos;s own{" "}
            <a href="https://www.who.int/news" target="_blank" rel="noopener noreferrer">
              newsroom
            </a>
            .
          </p>
        ) : (
          <ol className="who-updates">
            {whoUpdates.slice(0, SHOWN_UPDATES).map((u) => (
              <li className="who-update" key={u.id} id={`update-${u.id}`}>
                <div className="who-update-meta">
                  <time dateTime={u.sourcePublishedDate}>{formatDate(u.sourcePublishedDate)}</time>
                  <span aria-hidden="true">·</span>
                  <span>{u.topic}</span>
                </div>
                <h3>{u.title}</h3>
                <p>{u.summary}</p>
                <ul>
                  {u.keyPoints.map((k) => (
                    <li key={k.text}>{k.text}</li>
                  ))}
                </ul>
                <div className="who-update-footer">
                  <a href={u.url} target="_blank" rel="noopener noreferrer">
                    Read the full announcement on who.int <ExternalLink size={14} />
                  </a>
                  <span className="who-checked">
                    <ShieldCheck size={14} /> Checked against the WHO page on{" "}
                    {formatDate(u.checkedDate)}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="who-section" aria-labelledby="who-method">
        <h2 id="who-method">How we write these summaries</h2>
        <ol className="who-method">
          <li>Once a day we check WHO&apos;s official news feed for new announcements.</li>
          <li>
            An AI model drafts a short, plain-English summary and a few key points from the WHO
            page.
          </li>
          <li>
            Every key point must be backed by a sentence copied word for word from the WHO page, and
            every number in the summary must appear on that page.
          </li>
          <li>
            A separate automated check compares each statement with the WHO page again. If any check
            fails, the summary is not published.
          </li>
        </ol>
        <p>
          Automated checks reduce errors but cannot remove them completely. If you spot a mistake,
          please tell us through our <Link to="/contact">contact page</Link> and we will correct it
          in line with our <Link to="/corrections-policy">corrections policy</Link>.
        </p>
        <div className="policy-links">
          <Link to="/editorial-policy">Editorial standards</Link>
          <Link to="/fact-checking-policy">Fact-checking policy</Link>
          <Link to="/medical-disclaimer">Medical disclaimer</Link>
        </div>
      </section>
    </main>
  );
}
