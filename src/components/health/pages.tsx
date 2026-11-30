import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowRight, BookOpen, ChevronRight, Download, Search, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TopicGrid, SearchBox } from "./discovery";
import { countries, pageTitles, policies, site, slugify } from "@/lib/site";
import { publishedArticles, searchContent } from "@/lib/content";
export function Breadcrumb({ title }: { title: string }) {
  return (
    <div className="breadcrumb">
      <Link to="/">Home</Link>
      <ChevronRight size={12} />
      <span>{title}</span>
    </div>
  );
}
const emptySections = new Set([
  "conditions",
  "symptoms",
  "tests",
  "treatments",
  "lifestyle",
  "nutrition",
  "mental-health",
  "womens-health",
  "mens-health",
  "childrens-health",
  "senior-health",
  "questions",
  "healthcare-costs",
  "countries",
  "news",
  "blog",
  "authors",
  "medical-reviewers",
]);
export function GeneralPage({ section, detail }: { section: string; detail?: string }) {
  const title = detail
    ? detail
        .split("-")
        .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
        .join(" ")
    : (pageTitles[section] ?? "Health information");
  const text = policies[section];
  const collection = publishedArticles.filter(
    (article) => section === "blog" || article.category === (detail ?? section),
  );
  return (
    <main className="site-width page-main" id="main-content">
      <Breadcrumb title={title} />
      <span className="eyebrow">HEALTHANSWERHUB</span>
      <h1>{title}</h1>
      {text ? (
        <div className="policy-content">
          <h2>{text[0]}</h2>
          {text.slice(1).map((p) => (
            <p key={p}>{p}</p>
          ))}
          <div className="policy-links">
            <Link to="/editorial-policy">Editorial standards</Link>
            <Link to="/medical-disclaimer">Medical disclaimer</Link>
            <Link to="/contact">Contact us</Link>
          </div>
        </div>
      ) : (
        <>
          <p className="page-lead">
            {section === "countries"
              ? "Healthcare systems, access and costs vary around the world. Explore information with local context."
              : section === "authors" || section === "medical-reviewers"
                ? "Real expertise, transparently credited. Verified profiles will appear when contributors and reviewers join the publication."
                : "Discover questions, terminology and educational perspectives. Our first health articles are being prepared for approval."}
          </p>
          {section === "conditions" && !detail && <TopicGrid all />}
          {section === "tests" && !detail && (
            <div className="test-grid">
              {[
                "HbA1c",
                "Complete Blood Count",
                "Lipid Profile",
                "Liver Function Test",
                "Kidney Function Test",
                "Thyroid Profile",
                "Vitamin D Test",
                "Vitamin B12 Test",
                "ECG",
                "MRI",
                "CT Scan",
                "FibroScan",
              ].map((t) => (
                <Link to="/tests/$test" params={{ test: slugify(t) }} key={t}>
                  <BookOpen size={22} />
                  <h3>{t}</h3>
                  <span>
                    Explore topic <ArrowRight size={14} />
                  </span>
                </Link>
              ))}
            </div>
          )}
          {section === "countries" && !detail && (
            <div className="country-grid">
              {countries.map((c) => (
                <Link to="/countries/$country" params={{ country: slugify(c) }} key={c}>
                  {c}
                  <ArrowRight size={16} />
                </Link>
              ))}
            </div>
          )}
          {section === "lifestyle" && !detail && (
            <div className="mega-links">
              {[
                "Nutrition",
                "Exercise",
                "Sleep",
                "Weight Management",
                "Stress Management",
                "Preventive Health",
                "Healthy Ageing",
                "Metabolic Health",
              ].map((t) => (
                <Link key={t} to="/search" search={{ q: t, category: "all" }}>
                  {t}
                  <ArrowRight size={14} />
                </Link>
              ))}
            </div>
          )}
          {section === "questions" && !detail && (
            <div className="question-grid">
              {[
                "What is insulin resistance?",
                "What does HbA1c mean?",
                "What causes high blood pressure?",
                "What are the symptoms of vitamin D deficiency?",
                "What is the difference between PCOS and PCOD?",
                "What is the difference between a screening test and a diagnostic test?",
              ].map((q) => (
                <Link key={q} to="/search" search={{ q, category: "all" }}>
                  {q}
                  <ArrowRight size={16} />
                </Link>
              ))}
            </div>
          )}
          {collection.length > 0 ? (
            <div className="question-grid">
              {collection.map((article) => (
                <Link key={article.slug} to="/blog/$slug" params={{ slug: article.slug }}>
                  <span>{article.title}</span>
                  <ArrowRight size={16} />
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-panel">
              <BookOpen size={28} />
              <h2>Our collection is in preparation</h2>
              <p>
                {section === "authors" || section === "medical-reviewers"
                  ? "No verified profiles are published yet. We never invent professional credentials or medical review status."
                  : "No approved articles are published in this collection yet. Draft medical content is not available in public search or article listings."}
              </p>
              <div className="policy-links">
                <Link to="/editorial-policy">
                  Read our editorial standards <ArrowRight size={14} />
                </Link>
                <Link to="/write-for-us">Contribute your expertise</Link>
              </div>
            </div>
          )}
        </>
      )}
    </main>
  );
}
export function isEmptySection(section: string) {
  return emptySections.has(section);
}
export function SearchPage({
  query,
  category,
  onFilter,
}: {
  query: string;
  category: string;
  onFilter: (value: string) => void;
}) {
  const results = searchContent(query, category);
  return (
    <main className="site-width page-main" id="main-content">
      <Breadcrumb title="Search" />
      <h1>Find a little clarity</h1>
      <p className="page-lead">
        Search our published health information. Please don’t enter personal medical details.
      </p>
      <SearchBox initial={query} compact />
      <div className="search-filters">
        <label htmlFor="filter">Category</label>
        <select id="filter" value={category} onChange={(e) => onFilter(e.target.value)}>
          <option value="all">All categories</option>
          {["conditions", "symptoms", "tests", "treatments", "questions", "blog"].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <span>
          {results.length} published results{query ? ` for “${query}”` : ""}
        </span>
      </div>
      {results.length ? (
        results.map((article) => (
          <div className="empty-panel" key={article.slug}>
            <Link to="/blog/$slug" params={{ slug: article.slug }}>
              <h2>{article.title}</h2>
              <p>{article.description}</p>
            </Link>
          </div>
        ))
      ) : (
        <div className="empty-panel">
          <Search size={30} />
          <h2>{query ? "No published results yet" : "Our first articles are on their way"}</h2>
          <p>
            Our medical content is being prepared for approval. Unpublished drafts are never
            included in search. Try a broader topic or explore our health categories.
          </p>
          <div className="policy-links">
            <Link to="/conditions">
              Explore health topics <ArrowRight size={14} />
            </Link>
            <Link to="/tests">Browse medical tests</Link>
          </div>
        </div>
      )}
    </main>
  );
}
export function InquiryPage({
  advertise = false,
  contact = false,
}: {
  advertise?: boolean;
  contact?: boolean;
}) {
  const [prepared, setPrepared] = useState("");
  const title = contact
    ? "Contact HealthAnswerHub"
    : advertise
      ? (pageTitles["advertise"] ?? "Advertise")
      : (pageTitles["write-for-us"] ?? "Write for Us");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const body = Array.from(data.entries())
      .map(([name, value]) => `${name}: ${String(value)}`)
      .join("\n\n");
    setPrepared(body);
    if (site.contactEmail) {
      window.location.href = `mailto:${site.contactEmail}?subject=${encodeURIComponent(advertise ? "Advertising inquiry" : "Editorial inquiry")}&body=${encodeURIComponent(body)}`;
    }
  }
  function download() {
    const blob = new Blob([prepared], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = advertise ? "healthanswerhub-inquiry.txt" : "healthanswerhub-pitch.txt";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <main className="site-width page-main" id="main-content">
      <Breadcrumb title={contact ? "Contact" : advertise ? "Advertise" : "Write for Us"} />
      <span className="eyebrow">
        {advertise ? "MEANINGFUL PARTNERSHIPS" : "KNOWLEDGE WORTH SHARING"}
      </span>
      <h1>{title}</h1>
      <p className="page-lead">
        {contact
          ? "Questions about our publication, feedback or a correction? Prepare a message for our editorial team."
          : advertise
            ? "Collaborate on clearly disclosed educational content, brand awareness and expert perspectives. Editorial independence always comes first."
            : "Bring your expertise to a global health conversation. We welcome original, evidence-led contributions in clear, accessible language."}
      </p>
      <div className="inquiry-layout">
        <aside className="inquiry-aside">
          <h2>{advertise ? "Partnership opportunities" : "Who can contribute"}</h2>
          <ul>
            {(advertise
              ? [
                  "Sponsored educational articles",
                  "Healthcare brand awareness",
                  "Expert educational collaborations",
                  "Future newsletter sponsorships",
                ]
              : [
                  "Doctors and healthcare professionals",
                  "Medical researchers and registered dietitians",
                  "Health technology and insurance specialists",
                  "Diagnostic laboratories and hospitals",
                ]
            ).map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <h2>{advertise ? "Independent standards" : "What we look for"}</h2>
          <p>
            Original work, accurate sources, transparent qualifications and commercial disclosures.
            No unsupported medical claims, miracle cures, plagiarism or link schemes.
          </p>
          <div className="policy-links">
            <Link to="/editorial-policy">Editorial guidelines</Link>
            <Link to="/advertising-policy">Sponsorship policy</Link>
          </div>
          <h2>How submissions work</h2>
          <p>
            Prepare your {advertise ? "inquiry" : "pitch"} below. No messages are stored or sent by
            this website.{" "}
            {site.contactEmail
              ? "Your email application will open; delivery is not confirmed here."
              : "The submission address has not been configured yet. You can download your prepared message."}
          </p>
          <h2>Frequently asked questions</h2>
          <p>
            <strong>Does submission guarantee publication?</strong>
            <br />
            No. Every contribution must satisfy independent editorial and evidence requirements.
          </p>
        </aside>
        <form className="inquiry-form" onSubmit={submit}>
          {[
            "Full name",
            "Email address",
            "Organization",
            "Professional designation",
            "Website",
            "Proposed article title",
          ]
            .filter((t) => !advertise || t !== "Proposed article title")
            .map((t) => (
              <label className="field" key={t}>
                {t}
                <input
                  name={t}
                  type={t === "Email address" ? "email" : t === "Website" ? "url" : "text"}
                  required={["Full name", "Email address", "Proposed article title"].includes(t)}
                />
              </label>
            ))}
          <label className="field">
            {advertise ? "Partnership type" : "Target category"}
            <select name="Category">
              {(advertise
                ? [
                    "Sponsored educational article",
                    "Brand partnership",
                    "Expert collaboration",
                    "Newsletter sponsorship",
                  ]
                : [
                    "Health and wellness",
                    "Diabetes",
                    "Heart health",
                    "Cancer awareness",
                    "Women’s health",
                    "Mental health",
                    "Nutrition",
                    "Diagnostic tests",
                    "Healthcare technology",
                    "Medical research",
                    "Healthcare insurance",
                    "Senior care",
                    "Preventive healthcare",
                  ]
              ).map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Contribution type
            <select name="Contribution type">
              <option>Editorial</option>
              <option>Sponsored</option>
            </select>
          </label>
          {[
            "Article summary or inquiry",
            "Relevant qualifications",
            "Commercial relationships and disclosures",
          ].map((t) => (
            <label className="field wide-field" key={t}>
              {t}
              <textarea name={t} required={t === "Article summary or inquiry"} />
            </label>
          ))}
          <div className="wide-field">
            <Button type="submit">
              {site.contactEmail ? "Prepare email" : "Prepare inquiry"} <ArrowRight />
            </Button>
            <p className="fine-print">Preparing a message does not send it or confirm delivery.</p>
          </div>
          {prepared && (
            <div className="wide-field">
              <div role="status" className="notice">
                Message prepared, not sent.{" "}
                {site.contactEmail
                  ? "Complete sending in your email application."
                  : "Delivery is unavailable until a contact address is configured."}
              </div>
              <div className="form-result">{prepared}</div>
              <Button className="mt-4" variant="outline" type="button" onClick={download}>
                <Download />
                Download prepared message
              </Button>
            </div>
          )}
        </form>
      </div>
    </main>
  );
}
export function ArticlePage({ slug }: { slug: string }) {
  const article = publishedArticles.find((a) => a.slug === slug);
  if (!article) return <GeneralPage section="blog" detail="Article not published" />;
  return (
    <main className="site-width page-main">
      <Breadcrumb title={article.title} />
      <div className="article-layout">
        <aside className="article-toc">
          <strong>In this article</strong>
          <a href="#overview">Overview</a>
          <a href="#sources">Sources</a>
          <a href="#disclaimer">Medical disclaimer</a>
        </aside>
        <article className="article-main">
          {article.sponsored && (
            <div className="notice">
              Sponsored by {article.sponsorName}. {article.disclosure}
            </div>
          )}
          <h1>{article.title}</h1>
          <p className="page-lead">{article.description}</p>
          <p>
            By {article.author} · {article.publishedDate} · {article.readingTime} min read
          </p>
          {article.medicalReviewer && (
            <p>
              Medically reviewed by {article.medicalReviewer} · {article.reviewedDate}
            </p>
          )}
          <img src={article.featuredImage} alt={article.featuredImageAlt} />
          <h2 id="overview">Overview</h2>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              h1: ({ children }) => <h2>{children}</h2>,
              h2: ({ children }) => <h2 id={slugify(String(children))}>{children}</h2>,
              a: ({ href, children }) => (
                <a
                  href={href}
                  rel={article.sponsored ? "sponsored noopener noreferrer" : "noopener noreferrer"}
                >
                  {children}
                </a>
              ),
            }}
          >
            {article.body}
          </ReactMarkdown>
          {article.relatedArticles.length > 0 && (
            <>
              <h2>Related articles</h2>
              <div className="policy-links">
                {publishedArticles
                  .filter((related) => article.relatedArticles.includes(related.slug))
                  .map((related) => (
                    <Link key={related.slug} to="/blog/$slug" params={{ slug: related.slug }}>
                      {related.title}
                    </Link>
                  ))}
              </div>
            </>
          )}
          <h2 id="sources">Authoritative references</h2>
          <ol>
            {article.references.map((r) => (
              <li key={r.url}>
                <a href={r.url} rel="noopener noreferrer" target="_blank">
                  {r.title}
                </a>{" "}
                · {r.date}
              </li>
            ))}
          </ol>
          <div className="notice" id="disclaimer">
            <ShieldCheck size={20} />
            HealthAnswerHub provides educational information, not medical advice, diagnosis or
            treatment.
          </div>
          <Link to="/contact">Report a correction</Link>
        </article>
      </div>
    </main>
  );
}
