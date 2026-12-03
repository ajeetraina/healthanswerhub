import { Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  Activity,
  Baby,
  Bone,
  Brain,
  ChevronRight,
  CircleHelp,
  Droplets,
  Heart,
  Leaf,
  PersonStanding,
  Ribbon,
  Scale,
  Search,
  ShieldCheck,
  Stethoscope,
  TestTube2,
  Users,
  Wind,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { topics } from "@/lib/site";
import { publishedArticles, searchContent } from "@/lib/content";
import { conditionTitles, questions, reports, collectionAvailable } from "@/lib/collections";
import { ToolCards } from "./tools";
const icons = [
  Droplets,
  Heart,
  Activity,
  Activity,
  Ribbon,
  PersonStanding,
  PersonStanding,
  Brain,
  Baby,
  Users,
  Activity,
  Scale,
  Wind,
  Stethoscope,
  Bone,
  Leaf,
];
export function SearchBox({
  initial = "",
  compact = false,
}: {
  initial?: string;
  compact?: boolean;
}) {
  const [query, setQuery] = useState(initial);
  const navigate = useNavigate();
  const [focused, setFocused] = useState(false);
  const suggestions = query.trim().length >= 2 ? searchContent(query).slice(0, 5) : [];
  function submit(event: FormEvent) {
    event.preventDefault();
    void navigate({ to: "/search", search: { q: query, category: "all" } });
  }
  return (
    <div
      className="search-box-wrap"
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      <form className={`health-search ${compact ? "compact-search" : ""}`} onSubmit={submit}>
        <Search size={22} />
        <input
          aria-label="Search health information"
          placeholder="Search symptoms, diseases, tests or health questions..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-expanded={focused && suggestions.length > 0}
          aria-controls="published-suggestions"
        />
        <Button type="submit">
          Search <ArrowRight size={16} />
        </Button>
      </form>
      {focused && suggestions.length > 0 && (
        <ul id="published-suggestions" className="search-suggestions">
          {suggestions.map((a) => (
            <li key={a.slug}>
              <Link
                onMouseDown={(e) => e.preventDefault()}
                to="/blog/$slug"
                params={{ slug: a.slug }}
              >
                {a.title}
                <ArrowRight size={16} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
export function TopicGrid({ all = false }: { all?: boolean }) {
  return (
    <div className="topic-grid">
      {topics
        .filter(([, slug]) => collectionAvailable(publishedArticles, "conditions", slug))
        .slice(0, all ? 16 : 8)
        .map(([name, slug], i) => {
          const Icon = icons[i] ?? Activity;
          return (
            <Link
              className={`topic-tile tone-${i % 4}`}
              to="/conditions/$condition"
              params={{ condition: slug }}
              key={slug}
            >
              <span className="topic-icon">
                <Icon size={27} strokeWidth={1.6} />
              </span>
              <span>{name}</span>
              <ChevronRight size={15} />
            </Link>
          );
        })}
    </div>
  );
}
function Heading({
  eyebrow,
  title,
  to,
  label = "View all",
}: {
  eyebrow?: string;
  title: string;
  to: "/conditions" | "/questions" | "/tests" | "/lifestyle" | "/countries" | "/blog";
  label?: string;
}) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
      </div>
      <Link className="text-link" to={to}>
        {label}
        <ArrowRight size={16} />
      </Link>
    </div>
  );
}
export function Home() {
  const featured = [
    "fatty-liver-disease-causes-symptoms-grades-tests-and-treatment-options",
    "type-2-diabetes-symptoms-blood-sugar-diagnosis-and-healthcare-options",
    "high-blood-pressure-understanding-bp-readings-diagnosis-and-treatment",
  ]
    .map((slug) => publishedArticles.find((a) => a.slug === slug))
    .filter((a) => a !== undefined);
  const answers = questions.filter((q) => publishedArticles.some((a) => a.slug === q.slug));
  const latest = [...publishedArticles]
    .sort((a, b) => b.publishedDate.localeCompare(a.publishedDate))
    .slice(0, 4);
  return (
    <main className="discovery-home">
      <section className="search-hero">
        <div className="site-width">
          <div className="hero-eyebrow">
            <span /> HEALTH INFORMATION, MADE CLEAR
          </div>
          <h1>
            Your health questions.
            <br />A clearer place to start.
          </h1>
          <p>Understand your health, your medical reports and your everyday choices.</p>
          <SearchBox />
          <div className="suggested">
            <span>Popular answers</span>
            {answers.slice(1, 4).map((q) => (
              <Link key={q.slug} to="/blog/$slug" params={{ slug: q.slug }}>
                {q.title}
                <ChevronRight size={14} />
              </Link>
            ))}
          </div>
          <div className="hero-trust">
            <span>
              <ShieldCheck size={17} /> Sources you can check
            </span>
            <span>
              <GlobeIcon /> A global perspective
            </span>
            <span>
              <Heart size={17} /> Information, not a diagnosis
            </span>
          </div>
        </div>
      </section>
      <div className="site-width">
        <section className="content-section">
          <Heading
            eyebrow="EXPLORE THE BIG PICTURE"
            title="Find your health topic"
            to="/conditions"
            label="All conditions"
          />
          <div className="home-topic-links">
            {Object.entries(conditionTitles)
              .filter(([slug]) => collectionAvailable(publishedArticles, "conditions", slug))
              .map(([slug, name], i) => {
                const Icon = icons[i] ?? Activity;
                return (
                  <Link key={slug} to="/conditions/$condition" params={{ condition: slug }}>
                    <span className={`topic-icon tone-${i % 4}`}>
                      <Icon size={24} />
                    </span>
                    <span>{name}</span>
                    <ArrowRight size={17} />
                  </Link>
                );
              })}
          </div>
        </section>
        <section className="content-section featured-section">
          <Heading
            eyebrow="A CLOSER LOOK"
            title="Understand your health, one topic at a time"
            to="/blog"
            label="All articles"
          />
          <div className="featured-grid">
            {featured.map((a, i) => (
              <Link
                className="featured-article"
                key={a.slug}
                to="/blog/$slug"
                params={{ slug: a.slug }}
              >
                <div className="featured-image">
                  <img
                    src={a.featuredImage}
                    alt={a.featuredImageAlt}
                    width={1200}
                    height={800}
                    loading={i === 0 ? "eager" : "lazy"}
                  />
                  <span className="image-label">
                    {conditionTitles[a.category] ?? a.category.replaceAll("-", " ")}
                  </span>
                </div>
                <div className="featured-copy">
                  <h3>{a.title}</h3>
                  <p>{a.description}</p>
                  <span className="guide-link">
                    Read the guide <ArrowRight size={16} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
        <section className="content-section">
          <Heading
            eyebrow="STRAIGHT TO THE ANSWER"
            title="Health questions people ask"
            to="/questions"
            label="All questions"
          />
          <div className="question-grid">
            {answers.map((q) => (
              <Link key={q.slug} to="/blog/$slug" params={{ slug: q.slug }}>
                <span className="question-symbol">
                  <CircleHelp size={22} />
                </span>
                <span>{q.title}</span>
                <ArrowRight size={17} />
              </Link>
            ))}
          </div>
        </section>
      </div>
      <section className="tests-band">
        <div className="site-width">
          <Heading
            eyebrow="BEYOND THE NUMBERS"
            title="Make sense of your medical reports"
            to="/tests"
            label="Reports library"
          />
          <p className="section-intro">
            What a test measures, why it matters and what to ask your clinician.
          </p>
          <div className="report-home-grid">
            {reports.map((r) => (
              <Link key={r.slug} to="/tests/$test" params={{ test: r.slug }}>
                <TestTube2 size={24} />
                <h3>{r.title}</h3>
                <ArrowRight size={16} />
              </Link>
            ))}
          </div>
        </div>
      </section>
      <div className="site-width">
        <section className="content-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">UNDERSTAND YOUR NUMBERS</span>
              <h2>A little clarity, at your fingertips</h2>
            </div>
            <Link className="text-link" to="/tools">
              All health tools <ArrowRight size={16} />
            </Link>
          </div>
          <ToolCards />
        </section>
        <section className="content-section latest-section">
          <Heading title="Latest from HealthAnswerHub" to="/blog" label="All articles" />
          <div className="latest-grid">
            {latest.map((a) => (
              <Link key={a.slug} to="/blog/$slug" params={{ slug: a.slug }}>
                <span className="eyebrow">{a.category.replaceAll("-", " ")}</span>
                <h3>{a.title}</h3>
                <span className="article-date">
                  {a.publishedDate} · {a.readingTime} min read
                </span>
                <ArrowRight size={17} />
              </Link>
            ))}
          </div>
        </section>
      </div>
      <section className="editorial-standard-band">
        <div className="site-width">
          <ShieldCheck size={32} />
          <div>
            <h2>Trust starts with transparency.</h2>
            <p>
              Explore our sources, editorial standards and corrections policy. Medical review is
              labelled only when it has genuinely taken place.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link to="/editorial-policy">
              Our editorial standards <ArrowRight size={16} />
            </Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
function GlobeIcon() {
  return <Users size={17} />;
}
