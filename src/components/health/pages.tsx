import { Link } from "@tanstack/react-router";
import { useState, type CSSProperties, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Globe2,
  Leaf,
  Mail,
  Microscope,
  Search,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { TopicGrid, SearchBox, ConditionDirectory } from "./discovery";
import { countries, pageTitles, policies, site, slugify } from "@/lib/site";
import { publishedArticles, searchContent } from "@/lib/content";
import {
  linkedinEmbedUrl,
  sourcePostHeight,
  sourcePostWideHeight,
  youtubeEmbedUrl,
} from "@/lib/publication";
import {
  collectionArticles,
  collectionAvailable,
  conditionTitles,
  reports,
  questions,
} from "@/lib/collections";
import { contributors, verifiedReview } from "@/lib/contributors";
import { conditionDiet, dietOrder } from "@/lib/condition-diet";
import { articleOutline, keyTakeaways } from "@/lib/article-outline";
import { track } from "@/lib/engagement";
import { relatedArticlesFor } from "@/lib/related";
import { ArticleNavigation } from "./article-navigation";
import { ArticleTable } from "./sortable-table";
export function Breadcrumb({ title }: { title: string }) {
  return (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <Link to="/">Home</Link>
      <ChevronRight size={12} />
      <span>{title}</span>
    </nav>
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
    : (pageTitles[section] ??
      (section === "medicines" ? "Medicines and treatment explainers" : "Health information"));
  const text = policies[section];
  const collection = collectionArticles(publishedArticles, section, detail);
  const report = section === "tests" ? reports.find((r) => r.slug === detail) : undefined;
  const displayTitle = report?.title ?? (detail ? (conditionTitles[detail] ?? title) : title);
  const isConditions = section === "conditions";
  const diet = detail ? conditionDiet[detail] : undefined;
  const inner = (
    <>
      <span className="eyebrow">HEALTHANSWERHUB</span>
      <h1>{displayTitle}</h1>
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
            {report
              ? report.summary
              : section === "tests"
                ? "Understand what common medical tests measure. Reference ranges depend on the laboratory, units and your clinical circumstances."
                : section === "medicines" || section === "treatments"
                  ? "Explore medicine classes and treatment options within our published condition guides. Never start or stop medication without professional advice."
                  : `Explore published ${displayTitle.toLowerCase()} guides, explanations and health questions.`}
          </p>
          {diet && <ConditionDietPanel entry={diet} />}
          {section === "conditions" && detail && collection[0] && (
            <section className="hub-links">
              <h2>Symptoms, tests and treatment</h2>
              <div>
                {articleOutline(collection[0].body)
                  .filter((h) => /symptom|test|diagnos|treat|doctor|grade/i.test(h.text))
                  .map((h) => (
                    <Link
                      key={h.id}
                      to="/blog/$slug"
                      params={{ slug: collection[0]?.slug ?? "" }}
                      hash={h.id}
                    >
                      {h.text}
                    </Link>
                  ))}
              </div>
              <h2>Common questions</h2>
              <div>
                {questions
                  .filter((q) => collection.some((a) => a.slug === q.slug))
                  .map((q) => (
                    <Link key={q.slug} to="/blog/$slug" params={{ slug: q.slug }}>
                      {q.title}
                    </Link>
                  ))}
              </div>
            </section>
          )}
          {section === "symptoms" && (
            <div className="emergency-notice">
              <ShieldCheck size={22} />
              <p>
                For chest pain, difficulty breathing or sudden weakness, vision changes or
                difficulty speaking, contact your local emergency service. Do not wait for an online
                explanation.
              </p>
            </div>
          )}
          {section === "conditions" && !detail && <ConditionDirectory />}
          {section === "conditions" && !detail && (
            <>
              <h2 className="conditions-section-title">Browse by topic</h2>
              <div className="home-topic-links">
                {Object.entries(conditionTitles)
                  .filter(([slug]) => collectionAvailable(publishedArticles, "conditions", slug))
                  .map(([slug, name]) => (
                    <Link key={slug} to="/conditions/$condition" params={{ condition: slug }}>
                      {name}
                      <ArrowRight size={16} />
                    </Link>
                  ))}
              </div>
            </>
          )}
          {section === "tests" && !detail && (
            <div className="report-library">
              {reports.map((r) => (
                <Link key={r.slug} to="/tests/$test" params={{ test: r.slug }}>
                  <BookOpen size={22} />
                  <div>
                    <h2>{r.title}</h2>
                    <p>{r.summary}</p>
                  </div>
                  <ArrowRight size={18} />
                </Link>
              ))}
            </div>
          )}
          {report && (
            <>
              <section className="tool-method">
                <h2>What the test measures</h2>
                <p>{report.measures}</p>
                <h2>Why it is done</h2>
                <ul>
                  {report.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
                <h2>How to prepare</h2>
                <p>{report.preparation}</p>
                <h2>What the results mean</h2>
                <p>{report.results}</p>
                <h2>Understanding your report</h2>
                <p>
                  Use the units and reference interval printed by your laboratory. An out-of-range
                  result is not a diagnosis on its own. Your clinician considers symptoms,
                  medications, other results and previous measurements.
                </p>
                <h2>Questions to ask your clinician</h2>
                <ul>
                  <li>Why was this test requested?</li>
                  <li>Does this result need repeating or comparing with earlier tests?</li>
                  <li>Could medicines or another health condition affect the result?</li>
                  <li>What is the next step for my circumstances?</li>
                </ul>
                <h2>Reference</h2>
                <a
                  className="text-link"
                  href={report.source}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {report.sourceName} <ArrowRight size={16} />
                </a>
              </section>
              {publishedArticles
                .filter((a) => a.slug === report.articleSlug)
                .map((a) => (
                  <Link
                    className="report-related"
                    key={a.slug}
                    to="/blog/$slug"
                    params={{ slug: a.slug }}
                  >
                    <h3>{a.title}</h3>
                    <p>{a.description}</p>
                    <span className="text-link">
                      Read the complete guide <ArrowRight size={16} />
                    </span>
                  </Link>
                ))}
              <div className="notice">
                Educational information, not interpretation of your individual test result. Consult
                a qualified healthcare professional.
              </div>
            </>
          )}
          {section === "questions" && (
            <div className="question-grid">
              {questions
                .filter((q) => publishedArticles.some((a) => a.slug === q.slug))
                .map((q) => (
                  <Link key={q.slug} to="/blog/$slug" params={{ slug: q.slug }}>
                    {q.title}
                    <ArrowRight size={16} />
                  </Link>
                ))}
            </div>
          )}
          {isConditions && collection.length > 0 && (
            <h2 className="conditions-section-title">
              {detail ? "Related articles" : "Published articles"}
            </h2>
          )}
          {section === "tests" || section === "questions" ? null : collection.length > 0 ? (
            <div className="question-grid">
              {collection.map((article) => (
                <Link key={article.slug} to="/blog/$slug" params={{ slug: article.slug }}>
                  <div>
                    <h3>{article.title}</h3>
                    <p>{article.description}</p>
                  </div>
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
    </>
  );
  return (
    <main className="site-width page-main" id="main-content">
      <Breadcrumb title={displayTitle} />
      {isConditions ? (
        <div className="conditions-layout">
          <ConditionSidebar active={detail} />
          <div className="conditions-content">{inner}</div>
        </div>
      ) : (
        inner
      )}
    </main>
  );
}
function formatArticleDate(value: string) {
  const d = new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}
export function BlogPage() {
  const articles = [...publishedArticles].sort((a, b) =>
    (b.updatedDate || b.publishedDate).localeCompare(a.updatedDate || a.publishedDate),
  );
  return (
    <main className="site-width page-main" id="main-content">
      <Breadcrumb title="Blog" />
      <span className="eyebrow">HEALTHANSWERHUB</span>
      <h1>Latest Health Articles</h1>
      <p className="page-lead">
        Evidence-based health guides, explanations and answers — written clearly and checked against
        authoritative sources.
      </p>
      <div className="blog-grid">
        {articles.map((article) => (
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
              <div className="blog-card-meta">
                <span>{formatArticleDate(article.publishedDate)}</span>
                {article.readingTime ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{article.readingTime} min read</span>
                  </>
                ) : null}
              </div>
              <h3>{article.title}</h3>
              <p>{article.description}</p>
              <span className="guide-link">
                Read article <ArrowRight size={16} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
function ConditionSidebar({ active }: { active: string | undefined }) {
  return (
    <aside className="condition-sidebar" aria-label="Health topics">
      <span className="condition-sidebar-title">Health topics</span>
      <nav>
        <Link to="/conditions" className={active ? undefined : "active"}>
          All health topics
        </Link>
        {dietOrder.map((slug) => (
          <Link
            key={slug}
            to="/conditions/$condition"
            params={{ condition: slug }}
            className={active === slug ? "active" : undefined}
          >
            {conditionDiet[slug]?.title}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
function ConditionDietPanel({ entry }: { entry: (typeof conditionDiet)[string] }) {
  return (
    <section className="diet-panel" aria-label={`Foods for ${entry.title}`}>
      <div className="diet-panel-head">
        <span className="wfu-card-icon">
          <Leaf size={22} />
        </span>
        <div>
          <span className="eyebrow">WHAT TO EAT</span>
          <h2>Foods to eat with {entry.title}</h2>
          <p>{entry.intro}</p>
        </div>
      </div>
      <div className="diet-cols">
        <div className="diet-eat">
          <h3>Foods to eat</h3>
          <ul>
            {entry.eat.map((f) => (
              <li key={f.food}>
                <span className="diet-food">{f.food}</span>
                <span className="diet-why">{f.why}</span>
              </li>
            ))}
          </ul>
        </div>
        {entry.limit && entry.limit.length > 0 && (
          <div className="diet-limit">
            <h3>Foods to limit</h3>
            <ul>
              {entry.limit.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {entry.note && <p className="diet-note">{entry.note}</p>}
      <div className="diet-foot">
        <span>
          General educational information, not a personalized meal plan. Confirm changes with your
          doctor or a dietitian.
        </span>
        <a className="text-link" href={entry.source.url} target="_blank" rel="noopener noreferrer">
          {entry.source.title} <ArrowRight size={14} />
        </a>
      </div>
    </section>
  );
}
export function isEmptySection(section: string) {
  return emptySections.has(section) && !collectionAvailable(publishedArticles, section);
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
    q: "Does it cost anything to publish a guest post?",
    a: "Expert guest posts are free. We also accept paid posts. These are labelled as sponsored, name the sponsor and use sponsored links. Paid posts must meet the same editorial and evidence standards, and payment does not guarantee publication.",
  },
  {
    q: "Do you pay for contributions?",
    a: "No, we do not currently pay for articles. Contributors receive a credited byline and author profile.",
  },
  {
    q: "Can I include a link to my site?",
    a: "One relevant, non-promotional link is allowed and is no-follow by default. Links in paid posts are marked as sponsored. We do not sell do-follow backlinks.",
  },
  {
    q: "How long until I hear back?",
    a: "We read every pitch, but we are a small team, so response times vary.",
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
              <a
                className="wfu-email-cta"
                onClick={() => track("contributor_cta_click", { placement: "hero_email" })}
                href={`mailto:${site.contactEmail}?subject=${encodeURIComponent(
                  "Editorial inquiry",
                )}`}
              >
                <Mail size={18} /> Pitch Your Article — {site.contactEmail}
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
          <WriteFaq />
        </section>
        <section className="content-section" id="submit">
          <div className="section-heading">
            <div>
              <span className="eyebrow">KNOWLEDGE WORTH SHARING</span>
              <h2>Pitch your article</h2>
            </div>
          </div>
          <p className="page-lead">
            Build your pitch in three quick steps. We put it together as an email and open it in
            your own email app — nothing is sent or stored by this website.
          </p>
          <PitchBuilder />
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
            <a className="wfu-filled-cta" href="#submit">
              Pitch Your Article <ArrowRight />
            </a>
          </Button>
        </div>
      </section>
    </main>
  );
}
function WriteFaq() {
  const [open, setOpen] = useState(0);
  return (
    <div className="wfu-accordion">
      {writeFaqs.map(({ q, a }, i) => {
        const isOpen = open === i;
        return (
          <div className={`wfu-acc-item${isOpen ? " open" : ""}`} key={q}>
            <button
              type="button"
              className="wfu-acc-q"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? -1 : i)}
            >
              <span>{q}</span>
              <ChevronDown size={18} className="wfu-acc-chevron" />
            </button>
            {isOpen && <p className="wfu-acc-a">{a}</p>}
          </div>
        );
      })}
    </div>
  );
}
const pitchTopics = [
  "Conditions & symptoms",
  "Diagnostic tests",
  "Treatments & medicines",
  "Nutrition & diet",
  "Mental health",
  "Women’s health",
  "Healthy living & prevention",
  "Global & public health",
];
function PitchBuilder() {
  const [step, setStep] = useState(0);
  const [topic, setTopic] = useState("");
  const [title, setTitle] = useState("");
  const [pitch, setPitch] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [creds, setCreds] = useState("");
  const [copied, setCopied] = useState(false);
  const labels = ["Topic", "Your article", "About you"];
  const last = labels.length - 1;
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const canAdvance =
    step === 0
      ? Boolean(topic)
      : step === 1
        ? Boolean(title.trim() && pitch.trim())
        : Boolean(name.trim() && emailValid);
  const subject = `Article pitch${title.trim() ? `: ${title.trim()}` : ""}`;
  const body = [
    "Hello HealthAnswerHub editorial team,",
    "",
    "I would like to pitch an article for your consideration.",
    "",
    `Topic area: ${topic || "—"}`,
    `Working title: ${title.trim() || "—"}`,
    "",
    "Pitch / angle:",
    pitch.trim() || "—",
    "",
    `About me: ${name.trim() || "—"}${creds.trim() ? ` — ${creds.trim()}` : ""}`,
    `Reply to: ${email.trim() || "—"}`,
  ].join("\n");
  const mailto = `mailto:${site.contactEmail}?subject=${encodeURIComponent(
    subject,
  )}&body=${encodeURIComponent(body)}`;
  function go(delta: number) {
    setCopied(false);
    setStep((s) => Math.min(Math.max(s + delta, 0), last));
  }
  function copy() {
    track("contributor_cta_click", { placement: "pitch_copy" });
    const text = `To: ${site.contactEmail}\nSubject: ${subject}\n\n${body}`;
    navigator.clipboard
      ?.writeText(text)
      .then(() => setCopied(true))
      .catch(() => setCopied(false));
  }
  return (
    <div className="pitch-builder">
      <div className="pb-form">
        <ol className="pb-steps">
          {labels.map((l, i) => (
            <li key={l} className={i === step ? "active" : i < step ? "done" : ""}>
              <span className="pb-dot">{i < step ? <Check size={13} /> : i + 1}</span>
              <span className="pb-step-label">{l}</span>
            </li>
          ))}
        </ol>
        {step === 0 && (
          <div className="pb-panel">
            <h3>What would you like to write about?</h3>
            <p className="pb-hint">Pick the area that best fits your idea.</p>
            <div className="pb-chips">
              {pitchTopics.map((t) => (
                <button
                  type="button"
                  key={t}
                  className={topic === t ? "selected" : ""}
                  aria-pressed={topic === t}
                  onClick={() => setTopic(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        )}
        {step === 1 && (
          <div className="pb-panel">
            <h3>Tell us about your article</h3>
            <label className="field">
              Working title
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. How to read your HbA1c results"
                maxLength={120}
              />
            </label>
            <label className="field">
              Your pitch / angle
              <textarea
                value={pitch}
                onChange={(e) => setPitch(e.target.value)}
                placeholder="In 2–4 sentences, what will the article cover and why does it matter to readers?"
                maxLength={600}
              />
              <span className="pb-count">{pitch.length}/600</span>
            </label>
          </div>
        )}
        {step === 2 && (
          <div className="pb-panel">
            <h3>About you</h3>
            <label className="field">
              Full name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Dr. Jane Smith"
              />
            </label>
            <label className="field">
              Email address
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
              {email.trim() && !emailValid && (
                <span className="pb-error">Enter a valid email address.</span>
              )}
            </label>
            <label className="field">
              Credentials (optional)
              <input
                value={creds}
                onChange={(e) => setCreds(e.target.value)}
                placeholder="MBBS, Registered Dietitian, etc."
              />
            </label>
          </div>
        )}
        <div className="pb-nav">
          {step > 0 && (
            <Button type="button" variant="outline" onClick={() => go(-1)}>
              <ArrowLeft /> Back
            </Button>
          )}
          {step < last ? (
            <Button type="button" onClick={() => go(1)} disabled={!canAdvance}>
              Next <ArrowRight />
            </Button>
          ) : canAdvance ? (
            <Button asChild>
              <a
                href={mailto}
                onClick={() => track("contributor_cta_click", { placement: "pitch_email" })}
              >
                <Mail /> Open in email app
              </a>
            </Button>
          ) : (
            <Button type="button" disabled>
              <Mail /> Open in email app
            </Button>
          )}
        </div>
        <p className="fine-print">
          Your pitch opens in your own email app — nothing is sent or stored by this website.
        </p>
      </div>
      <aside className="pb-preview" aria-label="Email preview">
        <span className="pb-preview-label">Live preview</span>
        <div className="pb-preview-head">
          <span>To</span>
          {site.contactEmail}
        </div>
        <div className="pb-preview-head">
          <span>Subject</span>
          {subject}
        </div>
        <pre className="pb-preview-body">{body}</pre>
        {step === last && (
          <Button type="button" variant="outline" size="sm" onClick={copy}>
            {copied ? (
              <>
                <Check /> Copied
              </>
            ) : (
              <>
                <Copy /> Copy to clipboard
              </>
            )}
          </Button>
        )}
      </aside>
    </div>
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
  const outline = articleOutline(article.body);
  const author = contributors.find((c) => c.name === article.author);
  const reviewer = verifiedReview(article);
  const takeaways = keyTakeaways(article.body);
  const related = relatedArticlesFor(article, publishedArticles);
  const idFor = (offset = 0) =>
    outline[[...article.body.slice(0, offset).matchAll(/^(#{2,3})\s+(.+?)\s*#*$/gm)].length]?.id;
  return (
    <main className="site-width page-main article-page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={12} />
        <Link to="/blog">Articles</Link>
        <ChevronRight size={12} />
        <span>{article.title}</span>
      </nav>
      <div className="article-layout">
        <aside className="article-toc">
          <ArticleNavigation
            outline={outline}
            related={related.length > 0}
            originalPost={Boolean(article.sourcePosts?.length)}
          />
        </aside>
        <article className="article-main">
          {article.sponsored && (
            <div className="notice">
              Sponsored by {article.sponsorName}. {article.disclosure}
            </div>
          )}
          <span className="eyebrow">{article.category.replaceAll("-", " ")}</span>
          <h1>{article.title}</h1>
          <p className="article-deck">{article.description}</p>
          <div className="article-byline">
            <p>
              By{" "}
              {author ? (
                <Link to="/authors/$slug" params={{ slug: author.slug }}>
                  {author.name}
                </Link>
              ) : (
                article.author
              )}
            </p>
            <p>
              Published <time dateTime={article.publishedDate}>{article.publishedDate}</time>
              {article.updatedDate && article.updatedDate !== article.publishedDate && (
                <>
                  {" "}
                  · Updated <time dateTime={article.updatedDate}>{article.updatedDate}</time>
                </>
              )}{" "}
              · {article.readingTime} min read
            </p>
            {reviewer && (
              <p className="review-credit">
                <ShieldCheck size={16} /> Medically reviewed by{" "}
                <Link to="/medical-reviewers/$slug" params={{ slug: reviewer.slug }}>
                  {reviewer.name}
                </Link>{" "}
                · <time dateTime={article.reviewedDate}>{article.reviewedDate}</time>
              </p>
            )}
          </div>
          <details className="mobile-article-toc">
            <summary>In this article</summary>
            <ArticleNavigation
              outline={outline}
              related={related.length > 0}
              originalPost={Boolean(article.sourcePosts?.length)}
            />
          </details>
          <img
            className="article-cover"
            src={article.featuredImage}
            alt={article.featuredImageAlt}
            width={1200}
            height={800}
          />
          <section className="direct-answer" id="answer">
            <span className="eyebrow">AT A GLANCE</span>
            <p>{article.description}</p>
            {takeaways && (
              <>
                <h2>Key takeaways</h2>
                <ReactMarkdown>{takeaways}</ReactMarkdown>
              </>
            )}
          </section>
          <div className="article-prose">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                h1: ({ children }) => <h2>{children}</h2>,
                h2: ({ node, children }) => (
                  <h2 id={idFor(node?.position?.start.offset)}>{children}</h2>
                ),
                h3: ({ node, children }) => (
                  <h3 id={idFor(node?.position?.start.offset)}>{children}</h3>
                ),
                // A figure is not valid inside a paragraph, and breaks hydration there.
                p: ({ node, children }) => {
                  const only = node?.children.length === 1 ? node.children[0] : undefined;
                  return only?.type === "element" && only.tagName === "img" ? (
                    <>{children}</>
                  ) : (
                    <p>{children}</p>
                  );
                },
                table: ({ children }) => <ArticleTable>{children}</ArticleTable>,
                a: ({ href, children }) => (
                  <a
                    href={href}
                    rel={
                      article.sponsored ? "sponsored noopener noreferrer" : "noopener noreferrer"
                    }
                  >
                    {children}
                  </a>
                ),
                img: ({ src, alt }) =>
                  typeof src === "string" ? (
                    <figure className="article-figure">
                      <img src={src} alt={alt ?? ""} loading="lazy" width={1200} height={675} />
                      {alt ? <figcaption>{alt}</figcaption> : null}
                    </figure>
                  ) : null,
              }}
            >
              {article.body}
            </ReactMarkdown>
          </div>
          {article.video && youtubeEmbedUrl(article.video) && (
            <section id="watch" className="article-video">
              <h2>Watch</h2>
              <figure>
                <div className="article-video-frame">
                  <iframe
                    src={youtubeEmbedUrl(article.video)!}
                    title={article.video.title}
                    loading="lazy"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
                <figcaption>{article.video.title}</figcaption>
              </figure>
            </section>
          )}
          {article.sourcePosts && article.sourcePosts.length > 0 && (
            <section id="original-post" className="article-source-posts">
              <h2>{article.sourcePosts.length > 1 ? "Original posts" : "Original post"}</h2>
              <p>
                This article was inspired by the post below. It is embedded from LinkedIn and
                reflects the author’s own views.
              </p>
              {article.sourcePosts.map((post) => {
                const src = linkedinEmbedUrl(post);
                const wide = sourcePostWideHeight(post);
                return (
                  <figure key={post.url} className="source-post">
                    {src && (
                      <div
                        className={wide ? "source-post-frame is-wide" : "source-post-frame"}
                        style={
                          {
                            "--post-height": `${sourcePostHeight(post)}px`,
                            "--post-wide-height": `${wide ?? 0}px`,
                          } as CSSProperties
                        }
                      >
                        <iframe
                          src={src}
                          title={`LinkedIn post by ${post.author}`}
                          loading="lazy"
                          height={sourcePostHeight(post)}
                          allowFullScreen
                        />
                      </div>
                    )}
                    <figcaption>
                      Source: post by {post.author} on{" "}
                      <a href={post.url} rel="noopener noreferrer" target="_blank">
                        LinkedIn
                      </a>
                    </figcaption>
                  </figure>
                );
              })}
            </section>
          )}
          {related.length > 0 && (
            <section id="related">
              <h2>Continue reading</h2>
              <div className="article-related">
                {related.map((a) => (
                  <Link key={a.slug} to="/blog/$slug" params={{ slug: a.slug }}>
                    <h3>{a.title}</h3>
                    <ArrowRight size={18} />
                  </Link>
                ))}
              </div>
            </section>
          )}
          <section id="sources" className="article-sources">
            <h2>Authoritative references</h2>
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
            <p>
              Sources support the article; citation is not a claim that the source’s authors
              reviewed this page.
            </p>
          </section>
          <div className="notice" id="disclaimer">
            <ShieldCheck size={20} /> HealthAnswerHub provides educational information, not medical
            advice, diagnosis or treatment. For an emergency, contact your local emergency service.
          </div>
          <Link className="text-link" to="/contact">
            Report a correction <ArrowRight size={16} />
          </Link>
        </article>
      </div>
    </main>
  );
}
