import { Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  Activity,
  Baby,
  Bone,
  Brain,
  ChevronRight,
  Droplets,
  FileText,
  Heart,
  HelpCircle,
  Leaf,
  PersonStanding,
  Ribbon,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
  Wind,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { topics } from "@/lib/site";
import { publishedArticles, searchContent } from "@/lib/content";
import { conditionTitles, questions, collectionAvailable, reports } from "@/lib/collections";
import { howItWorksTopics } from "@/lib/how-it-works";
import { conditionDiet } from "@/lib/condition-diet";
import { ToolCards } from "./tools";
function conditionDirectory() {
  const map = new Map<string, string>();
  for (const [slug, name] of Object.entries(conditionTitles))
    if (collectionAvailable(publishedArticles, "conditions", slug)) map.set(slug, name);
  for (const slug of Object.keys(conditionDiet))
    if (!map.has(slug)) map.set(slug, conditionTitles[slug] ?? conditionDiet[slug]?.title ?? slug);
  return [...map.entries()]
    .map(([slug, title]) => ({ slug, title }))
    .sort((a, b) => a.title.localeCompare(b.title));
}
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
// Visual health banners shown on the homepage. Add a new entry here to publish
// another banner — image goes in public/images, href points to a published article.
const nutritionBanners = [
  {
    src: "/images/fruits-glycemic-index.webp",
    width: 1052,
    height: 1600,
    title: "Fruits by glycemic index",
    blurb:
      "Choose smart, eat right and manage blood sugar better. See which fruits are low, medium or high GI — and how to pair them for steadier blood sugar.",
    alt: "Infographic grouping fruits by glycemic index — low GI such as apple, pear, guava, cherries and avocado; medium GI such as pineapple, mango and banana; and high GI such as watermelon, dates and ripe banana — with tips for smart fruit choices.",
    href: "diabetes-diet-foods-to-eat-and-common-questions",
    note: "Educational information, not medical advice. Glycemic index varies with ripeness, portion size and preparation.",
  },
  {
    src: "/images/glucose-cost-of-poor-sleep.webp",
    width: 1368,
    height: 1362,
    title: "The glucose cost of poor sleep",
    blurb:
      "Less sleep can mean higher glucose — even when your diet and medicines are on track. See how poor sleep raises stress hormones and blunts insulin sensitivity, plus simple habits to protect your levels.",
    alt: "Infographic explaining how poor sleep raises blood glucose: stress hormones (cortisol) increase, the liver releases more glucose and insulin sensitivity decreases, with a chart showing up to 20–40% higher glucose after a single night of poor sleep and tips to aim for 7–8 hours of quality sleep.",
    href: "type-2-diabetes-symptoms-blood-sugar-diagnosis-and-healthcare-options",
    note: "Educational information, not medical advice. Effects may vary between individuals.",
  },
  // Temporarily disabled until the image is added at public/images/hidden-truths-about-fatty-liver.webp
  // {
  //   src: "/images/hidden-truths-about-fatty-liver.webp",
  //   width: 1083,
  //   height: 1414,
  //   title: "Hidden truths about fatty liver",
  //   blurb:
  //     "Liver enzymes can look normal even with early fibrosis, and it isn’t only about alcohol. Understand the biomarkers that really matter — ALT/AST, triglycerides, HOMA-IR, FIB-4 and FibroScan — and the clinical nutrition that helps.",
  //   alt: "Infographic on lesser-known facts about fatty liver disease: liver enzymes can be normal despite fat and early fibrosis, insulin resistance, visceral fat and poor sleep are major drivers, and it can progress silently — with key biomarkers (ALT/AST, triglycerides, fasting insulin and HOMA-IR, FIB-4/NFS, FibroScan) and an action plan covering protein, fibre, omega-3 and curcumin.",
  //   href: "fatty-liver-disease-causes-symptoms-grades-tests-and-treatment-options",
  //   note: "Educational information, not medical advice. Discuss tests and treatment with a qualified clinician.",
  // },
  {
    src: "/images/fatty-liver-weight-loss-strategies.webp",
    width: 1090,
    height: 1390,
    title: "Fatty liver & weight loss: newer strategies",
    blurb:
      "Beyond diet and exercise, science-backed habits can make a real difference — time-restricted eating, gut health, strength training, better sleep, morning sunlight, stress management and meal sequencing.",
    alt: "Infographic on lesser-known, evidence-informed strategies for fatty liver and weight loss: time your eating with a 10–12 hour overnight fast, feed your gut microbiome with fermented foods and plant fibres, build muscle with resistance training, fix sleep quality, get morning sunlight, manage everyday stress and try a meal sequence of vegetables then protein then carbs.",
    href: "fatty-liver-disease-causes-symptoms-grades-tests-and-treatment-options",
    note: "Educational information, not medical advice. Small, consistent changes add up — individual results vary.",
  },
  {
    src: "/images/diabetes-favourite-foods.webp",
    width: 1030,
    height: 1030,
    title: "Diabetes doesn’t mean declaring war on your favourite foods",
    blurb:
      "Roti, rice and potatoes aren’t automatically forbidden. What matters is your portion size, food combinations and overall eating habits. Learn to balance your meals instead of fearing every carbohydrate — stop fearing food and start understanding it.",
    alt: "Infographic titled ‘Diabetes doesn’t mean declaring war on your favourite foods’: roti, rice and potatoes are not automatically forbidden; what matters is portion size, food combinations and overall eating habits; learn to balance your meals instead of fearing every carbohydrate.",
    href: "diabetes-diet-foods-to-eat-and-common-questions",
    note: "Educational information, not medical advice. Discuss personalised portions and targets with your clinician or dietitian.",
  },
  {
    src: "/images/resistant-starch-gut-health.webp",
    width: 1040,
    height: 1370,
    title: "How resistant starch supports your gut health",
    blurb:
      "Resistant starch is a special carbohydrate that resists digestion in the small intestine and feeds the good bacteria in your gut. Find it in green bananas, cooked-and-cooled oats, potatoes, rice, lentils and beans — cook, cool for 4–12 hours, then enjoy cold or reheated.",
    alt: "Infographic ‘How resistant starch supports your gut health’: resistant starch is a carbohydrate that resists digestion and feeds good gut bacteria; top food sources include green bananas, cooked-and-cooled oats, potatoes, rice, lentils and beans; benefits include feeding beneficial gut bacteria, supporting a healthy gut barrier, promoting regular bowel movements, reducing inflammation and a diverse microbiome; use it by cooking, cooling for 4–12 hours, then eating cold or reheated.",
    href: "insulin-resistance-meaning-symptoms-and-tests",
    note: "Educational information, not medical advice. Introduce high-fibre foods gradually and discuss changes with your clinician.",
    source: {
      label: "Dr Adarsha Gowda on LinkedIn",
      url: "https://www.linkedin.com/posts/dr-adarsha-gowda-854a421a6_one-of-my-favorite-gut-health-tips-is-something-share-7535879437494476800-wzqP/",
    },
  },
  {
    src: "/images/gluten-free-snacks-evening.webp",
    width: 1368,
    height: 1358,
    title: "Gluten-free snacks: 5 easy bites for evening munching",
    blurb:
      "Naturally gluten-free and nutritious evening snacks that curb cravings and keep you energized — masala makhana, besan chilla bites, sweet potato chaat, poha chivra and corn & paneer tikkis, each offering a good mix of protein, fibre and key micronutrients.",
    alt: "Infographic ‘Gluten-free snacks: 5 easy bites for evening munching’ featuring masala makhana (light, crunchy, antioxidant-rich), besan chilla bites (protein-packed), sweet potato chaat (fibre-rich and gut-friendly), poha chivra (light, nutty crunch) and corn & paneer tikkis (protein-rich), with a dietitian’s note that they are naturally gluten-free, provide protein, fibre and micronutrients and help curb unhealthy cravings.",
    href: "diabetes-diet-foods-to-eat-and-common-questions",
    note: "Educational information, not medical advice. Portion sizes still matter — adjust to your own nutrition goals.",
    source: {
      label: "Tarang Jassal on LinkedIn",
      url: "https://www.linkedin.com/posts/tarang-jassal-59a48419a_fuelchemy-glutenfreesnacks-healthysnacking-share-7535594169931563008-cxIh/",
    },
  },
];
export function ConditionDirectory() {
  const [query, setQuery] = useState("");
  const directory = conditionDirectory();
  const activeLetters = new Set(directory.map((d) => d.title[0]?.toUpperCase()));
  const q = query.trim().toLowerCase();
  const filtered = q ? directory.filter((d) => d.title.toLowerCase().includes(q)) : directory;
  const groups = ALPHABET.map((letter) => ({
    letter,
    items: filtered.filter((d) => d.title[0]?.toUpperCase() === letter),
  })).filter((g) => g.items.length > 0);
  return (
    <section className="content-section condition-directory">
      <div className="cd-grid">
        <div className="cd-panel">
          <h2>Find conditions by alphabet</h2>
          <div className="cd-alphabet">
            {ALPHABET.map((letter) =>
              activeLetters.has(letter) ? (
                <a key={letter} href={`#cond-${letter}`} className="cd-letter active">
                  {letter}
                </a>
              ) : (
                <span key={letter} className="cd-letter" aria-disabled="true">
                  {letter}
                </span>
              ),
            )}
          </div>
        </div>
        <div className="cd-panel">
          <h2>Search conditions</h2>
          <div className="cd-search">
            <Search size={18} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search conditions..."
              aria-label="Search conditions"
            />
          </div>
          <p>
            Explore our published condition guides — including foods to eat, symptoms, tests and
            common questions. Jump to a letter or search to find a topic quickly.
          </p>
        </div>
      </div>
      <div className="cd-listings">
        {groups.map((g) => (
          <div className="cd-group" id={`cond-${g.letter}`} key={g.letter}>
            <span className="cd-group-letter">{g.letter}</span>
            <ul>
              {g.items.map((d) => (
                <li key={d.slug}>
                  <Link to="/conditions/$condition" params={{ condition: d.slug }}>
                    {d.title}
                    <ChevronRight size={14} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {filtered.length === 0 && <p className="cd-empty">No conditions match “{query}”.</p>}
      </div>
    </section>
  );
}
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
  placeholder = "Search symptoms, diseases, tests or health questions...",
}: {
  initial?: string;
  compact?: boolean;
  placeholder?: string;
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
          role="combobox"
          aria-label="Search health information"
          aria-autocomplete="list"
          placeholder={placeholder}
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
  return (
    <main className="discovery-home">
      <section className="search-hero">
        <div className="site-width">
          <div className="hero-eyebrow">
            <span /> HEALTH INFORMATION, MADE CLEAR
          </div>
          <h1>
            Your Health Questions.
            <br />
            Clear, Reliable Answers.
          </h1>
          <p>
            Understand your symptoms, medical reports, health conditions and everyday wellness
            through accessible, evidence-based information.
          </p>
          <SearchBox placeholder="What would you like to understand today?" />
          <div className="suggested">
            <span>Suggested topics</span>
            {[
              "HbA1c",
              "Fatty liver",
              "PCOS",
              "Vitamin D deficiency",
              "High cholesterol",
              "Insulin resistance",
            ].map((t) => (
              <Link key={t} to="/search" search={{ q: t, category: "all" }}>
                {t}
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
        {nutritionBanners.length > 0 && (
          <section className="content-section nutrition-banners">
            <div className="section-heading">
              <div>
                <span className="eyebrow">HEALTH, MADE VISUAL</span>
                <h2>Understand your health with simple visual guides</h2>
              </div>
              <Link className="text-link" to="/conditions">
                All guides <ArrowRight size={16} />
              </Link>
            </div>
            {nutritionBanners.map((b) => (
              <article className="nutri-banner" key={b.src}>
                <Link
                  className="nutri-figure"
                  to="/blog/$slug"
                  params={{ slug: b.href }}
                  aria-label={b.title}
                >
                  <img src={b.src} alt={b.alt} width={b.width} height={b.height} loading="lazy" />
                </Link>
                <div className="nutri-copy">
                  <h3>{b.title}</h3>
                  <p>{b.blurb}</p>
                  <Link className="guide-link" to="/blog/$slug" params={{ slug: b.href }}>
                    Read the full guide <ArrowRight size={16} />
                  </Link>
                  <span className="nutri-note">{b.note}</span>
                  {"source" in b && b.source ? (
                    <span className="nutri-note nutri-source">
                      Source:{" "}
                      <a href={b.source.url} target="_blank" rel="noopener noreferrer nofollow">
                        {b.source.label}
                      </a>
                    </span>
                  ) : null}
                </div>
              </article>
            ))}
          </section>
        )}
        <section className="content-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">UNDERSTAND YOUR MEDICAL REPORTS</span>
              <h2>Make sense of your test results</h2>
            </div>
            <Link className="text-link" to="/tests">
              All medical tests <ArrowRight size={16} />
            </Link>
          </div>
          <div className="report-home-grid">
            {reports.map((r) => (
              <Link key={r.slug} to="/tests/$test" params={{ test: r.slug }}>
                <FileText size={20} />
                <h3>{r.title}</h3>
                <ArrowRight size={16} />
              </Link>
            ))}
          </div>
        </section>
        <section className="content-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">HOW IT WORKS</span>
              <h2>Understand how your body works</h2>
            </div>
            <Link className="text-link" to="/how-it-works">
              All explainers <ArrowRight size={16} />
            </Link>
          </div>
          <div className="report-home-grid">
            {howItWorksTopics.slice(0, 6).map((t) => (
              <Link key={t.slug} to="/how-it-works/$topic" params={{ topic: t.slug }}>
                <Sparkles size={20} />
                <h3>{t.title}</h3>
                <ArrowRight size={16} />
              </Link>
            ))}
          </div>
        </section>
        {answers.length > 0 && (
          <section className="content-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">COMMON HEALTH QUESTIONS</span>
                <h2>Straight answers to everyday questions</h2>
              </div>
              <Link className="text-link" to="/questions">
                All questions <ArrowRight size={16} />
              </Link>
            </div>
            <div className="question-grid">
              {answers.map((q) => (
                <Link key={q.slug} to="/blog/$slug" params={{ slug: q.slug }}>
                  <span className="question-symbol">
                    <HelpCircle size={18} />
                  </span>
                  {q.title}
                  <ArrowRight size={16} />
                </Link>
              ))}
            </div>
          </section>
        )}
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
