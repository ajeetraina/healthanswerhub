import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  ChevronRight,
  Download,
  Globe2,
  Leaf,
  Microscope,
  Search,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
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
const writeBenefits = [
  {
    icon: Globe2,
    title: "Reach an informed global audience",
    text: "Your words reach readers actively searching for trustworthy, easy-to-understand health answers around the world.",
  },
  {
    icon: BadgeCheck,
    title: "A credited byline",
    text: "Every published contribution carries your name and professional credentials through a verified author profile.",
  },
  {
    icon: ShieldCheck,
    title: "Editorial & fact-check support",
    text: "Our editors review structure, clarity and sourcing with you before anything is published.",
  },
  {
    icon: Users,
    title: "Join a growing community",
    text: "Strong first contributions can lead to an ongoing role as a regular HealthAnswerHub contributor.",
  },
];
const writeTopics = [
  {
    icon: Stethoscope,
    title: "Condition & treatment explainers",
    text: "Plain-language guides to conditions, symptoms and the treatment options people are searching for.",
  },
  {
    icon: Microscope,
    title: "Tests & diagnostics",
    text: "What a medical test measures, why it is used and how to make sense of the results.",
  },
  {
    icon: Leaf,
    title: "Nutrition & healthy living",
    text: "Practical, evidence-led guidance on food, movement, sleep and prevention.",
  },
  {
    icon: Globe2,
    title: "Global health perspectives",
    text: "How healthcare, access and costs differ across countries and regions.",
  },
];
const writeGuidelines = [
  {
    title: "Original and unpublished",
    text: "Submit original work that has not appeared elsewhere. No AI-generated filler or spun content.",
  },
  {
    title: "Evidence first",
    text: "Support every health claim with authoritative sources — WHO, NHS, NIH or peer-reviewed research — and cite them clearly.",
  },
  {
    title: "Clear and accessible",
    text: "Aim for roughly 1,000–2,000 words in plain language, with a logical structure and helpful headings.",
  },
  {
    title: "Accurate and current",
    text: "Facts should be dated and verifiable. Flag anything that varies by country or clinical guideline.",
  },
  {
    title: "Transparent credentials & disclosures",
    text: "Share your real name, qualifications and any commercial relationships. We never invent reviewer status.",
  },
  {
    title: "Responsible linking",
    text: "At most one relevant, non-promotional link. No miracle cures, link schemes or unsupported supplement claims.",
  },
];
const writeSteps = [
  {
    title: "Pitch your idea",
    text: "Send a working title and a short angle so we can check it fits our readers.",
  },
  {
    title: "Get the go-ahead",
    text: "We confirm the scope, a suggested length and a rough timeline with you.",
  },
  {
    title: "Draft together",
    text: "Write your piece while our editors review sourcing, clarity and balance alongside you.",
  },
  {
    title: "Publish with your byline",
    text: "Approved articles go live with your credited profile, subject to editorial and evidence checks.",
  },
];
const writeFaqs = [
  {
    q: "Do you pay for contributions?",
    a: "We are an independent publication preparing for launch and do not currently offer payment. Contributors receive a credited byline and author profile.",
  },
  {
    q: "Can I include a link to my site?",
    a: "One relevant, non-promotional link is allowed and is no-follow by default. We do not sell do-follow backlinks.",
  },
  {
    q: "How long until I hear back?",
    a: "We review pitches as our editorial team grows, so response times may vary during launch.",
  },
  {
    q: "Do you accept AI-generated articles?",
    a: "No. Generated text is not a source of evidence and will not be published as original work.",
  },
  {
    q: "Which topics are rejected?",
    a: "Miracle cures, fake testimonials, unsupported medical claims, plagiarism and purely promotional pieces.",
  },
  {
    q: "Does submitting guarantee publication?",
    a: "No. Every contribution must meet independent editorial and evidence requirements before it can be published.",
  },
];
export function WriteForUsPage() {
  return (
    <main id="main-content">
      <section className="wfu-hero">
        <div className="site-width">
          <span className="hero-eyebrow">
            <span /> WRITE FOR HEALTHANSWERHUB
          </span>
          <h1>Share your health expertise with a global audience</h1>
          <p>
            HealthAnswerHub welcomes doctors, researchers, dietitians and healthcare professionals
            to contribute clear, evidence-based health writing. Pitch an idea and help readers
            around the world understand their health a little better.
          </p>
          <div className="wfu-cta">
            <Button asChild size="lg">
              <a href="#submit">
                Pitch Your Article <ArrowRight />
              </a>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/editorial-policy">Read editorial standards</Link>
            </Button>
          </div>
        </div>
      </section>
      <div className="site-width">
        <section className="content-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">WHY CONTRIBUTE</span>
              <h2>Why write for HealthAnswerHub?</h2>
            </div>
          </div>
          <div className="wfu-grid">
            {writeBenefits.map(({ icon: Icon, title, text }) => (
              <div className="wfu-card" key={title}>
                <span className="wfu-card-icon">
                  <Icon size={22} />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="content-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">TOPICS WE PUBLISH</span>
              <h2>What we are looking for</h2>
            </div>
          </div>
          <div className="wfu-grid">
            {writeTopics.map(({ icon: Icon, title, text }) => (
              <div className="wfu-card" key={title}>
                <span className="wfu-card-icon">
                  <Icon size={22} />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="content-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">OUR STANDARDS</span>
              <h2>Editorial & medical guidelines</h2>
            </div>
            <Link className="text-link" to="/editorial-policy">
              Full editorial policy <ArrowRight size={16} />
            </Link>
          </div>
          <ol className="wfu-guidelines">
            {writeGuidelines.map(({ title, text }, i) => (
              <li key={title}>
                <span className="wfu-num">{i + 1}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className="content-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">THE PROCESS</span>
              <h2>How submission works</h2>
            </div>
          </div>
          <div className="wfu-steps">
            {writeSteps.map(({ title, text }, i) => (
              <div className="wfu-step" key={title}>
                <span className="wfu-step-num">{i + 1}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="content-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">GOOD TO KNOW</span>
              <h2>Frequently asked questions</h2>
            </div>
          </div>
          <div className="wfu-faq">
            {writeFaqs.map(({ q, a }) => (
              <div className="wfu-faq-item" key={q}>
                <h3>{q}</h3>
                <p>{a}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="content-section" id="submit">
          <div className="section-heading">
            <div>
              <span className="eyebrow">KNOWLEDGE WORTH SHARING</span>
              <h2>Pitch your article</h2>
            </div>
          </div>
          <p className="page-lead">
            Prepare your pitch below. No messages are stored or sent by this website.{" "}
            {site.contactEmail
              ? "Your email application will open; delivery is not confirmed here."
              : "A submission address has not been configured yet, so you can download your prepared message to send yourself."}
          </p>
          {site.contactEmail && (
            <p className="page-lead">
              You can also email us directly at{" "}
              <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>.
            </p>
          )}
          <PitchForm />
        </section>
      </div>
      <section className="contribute-band">
        <div className="site-width">
          <div>
            <span className="eyebrow">SHARE YOUR EXPERTISE</span>
            <h2>Ready to contribute?</h2>
            <p>
              Bring your perspective to a global health conversation. Editorial independence always
              comes first.
            </p>
          </div>
          <Button asChild size="lg">
            <a href="#submit">
              Pitch Your Article <ArrowRight />
            </a>
          </Button>
        </div>
      </section>
    </main>
  );
}
function PitchForm() {
  const [prepared, setPrepared] = useState("");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const body = Array.from(data.entries())
      .map(([name, value]) => `${name}: ${String(value)}`)
      .join("\n\n");
    setPrepared(body);
    if (site.contactEmail) {
      window.location.href = `mailto:${site.contactEmail}?subject=${encodeURIComponent(
        "Editorial inquiry",
      )}&body=${encodeURIComponent(body)}`;
    }
  }
  function download() {
    const blob = new Blob([prepared], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "healthanswerhub-pitch.txt";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <form className="inquiry-form" onSubmit={submit}>
      {[
        "Full name",
        "Email address",
        "Professional designation",
        "Website",
        "Proposed article title",
      ].map((t) => (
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
        Target category
        <select name="Category">
          {[
            "Health conditions",
            "Symptoms",
            "Diagnostic tests",
            "Treatments",
            "Nutrition",
            "Healthy living",
            "Women’s health",
            "Men’s health",
            "Mental health",
            "Senior care",
            "Global health",
          ].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      {[
        "Article summary or pitch",
        "Relevant qualifications",
        "Commercial relationships and disclosures",
      ].map((t) => (
        <label className="field wide-field" key={t}>
          {t}
          <textarea name={t} required={t === "Article summary or pitch"} />
        </label>
      ))}
      <div className="wide-field">
        <Button type="submit">
          {site.contactEmail ? "Prepare email" : "Prepare pitch"} <ArrowRight />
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
