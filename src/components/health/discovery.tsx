import { Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  Activity,
  Apple,
  Baby,
  Bone,
  Brain,
  ChevronRight,
  CircleHelp,
  Droplets,
  GlassWater,
  Heart,
  Leaf,
  Nut,
  PersonStanding,
  Ribbon,
  Scale,
  Search,
  ShieldCheck,
  Stethoscope,
  Sun,
  TestTube2,
  Timer,
  Users,
  Wind,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { topics, countries, slugify } from "@/lib/site";
import liver from "@/assets/liver-editorial.webp";
import nutrition from "@/assets/nutrition-editorial.webp";
import pressure from "@/assets/blood-pressure-editorial.webp";
import { publishedArticles } from "@/lib/content";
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
  function submit(event: FormEvent) {
    event.preventDefault();
    void navigate({ to: "/search", search: { q: query, category: "all" } });
  }
  return (
    <form className={`health-search ${compact ? "compact-search" : ""}`} onSubmit={submit}>
      <Search size={22} />
      <input
        aria-label="Search health information"
        placeholder="Search symptoms, diseases, tests or health questions..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <Button type="submit">
        Search <ArrowRight size={16} />
      </Button>
    </form>
  );
}
export function TopicGrid({ all = false }: { all?: boolean }) {
  return (
    <div className="topic-grid">
      {topics.slice(0, all ? 16 : 8).map(([name, slug], i) => {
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
const glycemicGroups = [
  {
    tone: "low",
    label: "Low GI",
    range: "GI ≤ 55",
    note: "Better choice — supports steadier blood sugar",
    fruits: [
      { emoji: "🥑", name: "Avocado", gi: "15" },
      { emoji: "🍒", name: "Cherries", gi: "22" },
      { emoji: "🍑", name: "Plum", gi: "24" },
      { emoji: "🍊", name: "Grapefruit", gi: "25" },
      { emoji: "🫐", name: "Berries", gi: "25–40" },
      { emoji: "🍈", name: "Guava", gi: "31" },
      { emoji: "🍑", name: "Apricot", gi: "32" },
      { emoji: "🍎", name: "Apple", gi: "36" },
      { emoji: "🍐", name: "Pear", gi: "38" },
      { emoji: "🍑", name: "Peach", gi: "42" },
      { emoji: "🍊", name: "Orange", gi: "43" },
      { emoji: "🥝", name: "Kiwi", gi: "47" },
    ],
  },
  {
    tone: "medium",
    label: "Medium GI",
    range: "GI 56 – 69",
    note: "Enjoy in moderation",
    fruits: [
      { emoji: "🥭", name: "Mango", gi: "56" },
      { emoji: "🍈", name: "Papaya", gi: "58" },
      { emoji: "🍍", name: "Pineapple", gi: "59" },
      { emoji: "🟣", name: "Figs (Anjeer)", gi: "61" },
      { emoji: "🔴", name: "Pomegranate", gi: "61" },
      { emoji: "🍌", name: "Banana", gi: "62" },
      { emoji: "🍇", name: "Raisins", gi: "64" },
      { emoji: "🍈", name: "Muskmelon", gi: "65" },
      { emoji: "🍒", name: "Lychee", gi: "66" },
    ],
  },
  {
    tone: "high",
    label: "High GI",
    range: "GI ≥ 70",
    note: "Limit intake — may spike blood sugar quickly",
    fruits: [
      { emoji: "🧡", name: "Persimmon", gi: "70" },
      { emoji: "🍑", name: "Dried Apricots", gi: "70" },
      { emoji: "🍉", name: "Watermelon", gi: "72" },
      { emoji: "🤍", name: "Longan", gi: "72" },
      { emoji: "🍇", name: "Grapes", gi: "73" },
      { emoji: "🍈", name: "Jackfruit", gi: "75" },
      { emoji: "🍌", name: "Ripe Banana", gi: "83" },
      { emoji: "🌴", name: "Dried Dates", gi: "101" },
      { emoji: "🫐", name: "Dates", gi: "103" },
    ],
  },
] as const;
const glycemicTips = [
  { icon: Scale, text: "Choose low GI fruits daily" },
  { icon: Timer, text: "Control portions — one small fruit at a time" },
  { icon: Apple, text: "Eat whole fruits, not juices" },
  { icon: Nut, text: "Combine with nuts, seeds or yogurt" },
  { icon: GlassWater, text: "Stay hydrated and stay active" },
];
function GlycemicIndexBand() {
  return (
    <section className="gi-band">
      <div className="site-width">
        <div className="gi-header">
          <span className="gi-badge">
            <Droplets size={15} /> SMART EATING GUIDE
          </span>
          <h2>Fruits by Glycemic Index (GI)</h2>
          <p>Choose smart. Eat right. Manage blood sugar better.</p>
        </div>
        <div className="gi-columns">
          {glycemicGroups.map((group) => (
            <div className={`gi-col gi-${group.tone}`} key={group.label}>
              <div className="gi-col-head">
                <h3>{group.label}</h3>
                <span className="gi-range">{group.range}</span>
                <span className="gi-note">{group.note}</span>
              </div>
              <ul className="gi-list">
                {group.fruits.map((fruit) => (
                  <li key={fruit.name}>
                    <span className="gi-fruit" aria-hidden="true">
                      {fruit.emoji}
                    </span>
                    <span className="gi-name">{fruit.name}</span>
                    <span className="gi-value">{fruit.gi}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="gi-disclaimer">
          GI can vary with ripeness, portion size and preparation. Pair fruits with protein, healthy
          fats or fibre for better blood sugar control.
        </p>
        <div className="gi-tips">
          {glycemicTips.map(({ icon: Icon, text }) => (
            <div className="gi-tip" key={text}>
              <span className="gi-tip-icon">
                <Icon size={20} />
              </span>
              <span>{text}</span>
            </div>
          ))}
        </div>
        <div className="gi-footer">
          <ShieldCheck size={20} />
          <p>
            <strong>Right fruits. Right portions. Better health.</strong> Educational information
            only — not medical advice. Ask your clinician about your individual needs.
          </p>
        </div>
      </div>
    </section>
  );
}
export function Home() {
  const latestArticles = [...publishedArticles]
    .sort((a, b) => b.publishedDate.localeCompare(a.publishedDate))
    .slice(0, 3);
  const queries = [
    "What is insulin resistance?",
    "What does HbA1c mean?",
    "What is grade 1 fatty liver?",
  ];
  return (
    <main>
      <section className="search-hero">
        <div className="site-width">
          <div className="hero-eyebrow">
            <span /> HEALTH INFORMATION, MADE CLEAR
          </div>
          <h1>
            What health question
            <br className="mobile-break" /> is on your mind?
          </h1>
          <p>
            Explore reliable, easy-to-understand information about health conditions,
            <br className="desktop-break" /> symptoms, medical tests and healthy living.
          </p>
          <SearchBox />
          <div className="suggested">
            <span>Questions to explore</span>
            {queries.map((q) => (
              <Link key={q} to="/search" search={{ q, category: "all" }}>
                {q}
                <ArrowUpRightSmall />
              </Link>
            ))}
          </div>
          <div className="hero-trust">
            <span>
              <ShieldCheck size={17} />
              Evidence-led editorial standards
            </span>
            <span>
              <GlobeIcon />A global health perspective
            </span>
            <span>
              <Heart size={17} />
              Information, not a diagnosis
            </span>
          </div>
        </div>
      </section>
      <div className="site-width">
        <section className="content-section topic-section">
          <Heading title="Explore health topics" to="/conditions" label="All health topics" />
          <TopicGrid />
        </section>
        <section className="content-section guides-section">
          <Heading
            eyebrow="A CLOSER LOOK"
            title="Understand your health, one topic at a time"
            to="/conditions"
            label="Explore health guides"
          />
          <div className="editorial-grid">
            <Link
              className="lead-guide"
              to="/conditions/$condition"
              params={{ condition: "liver-health" }}
            >
              <div className="guide-image">
                <img
                  src={liver}
                  alt="Anatomical liver model on a mint background"
                  width={1200}
                  height={800}
                />
                <span className="image-label">LIVER HEALTH</span>
              </div>
              <div className="guide-body">
                <span className="eyebrow">THE BIG PICTURE</span>
                <h3>Your guide to understanding liver health</h3>
                <p>Explore the questions, medical tests and terminology around liver health.</p>
                <span className="guide-link">
                  Explore the topic <ArrowRight size={16} />
                </span>
              </div>
            </Link>
            <div className="support-guides">
              <Link className="small-guide" to="/nutrition">
                <img
                  loading="lazy"
                  src={nutrition}
                  alt="Whole grain bread, leafy greens, avocado and blueberries"
                  width={1008}
                  height={704}
                />
                <div>
                  <span className="eyebrow">NUTRITION & WELLNESS</span>
                  <h3>Making sense of nutrition and everyday food choices</h3>
                  <p>A thoughtful starting point for food and health.</p>
                  <span className="guide-link">
                    Explore nutrition <ArrowRight size={15} />
                  </span>
                </div>
              </Link>
              <Link
                className="small-guide"
                to="/conditions/$condition"
                params={{ condition: "heart-health" }}
              >
                <img
                  loading="lazy"
                  src={pressure}
                  alt="Digital blood pressure monitor and heart model"
                  width={1008}
                  height={704}
                />
                <div>
                  <span className="eyebrow">HEART HEALTH</span>
                  <h3>A clearer picture of your heart health</h3>
                  <p>Discover blood pressure, cholesterol and more.</p>
                  <span className="guide-link">
                    Explore heart health <ArrowRight size={15} />
                  </span>
                </div>
              </Link>
              <div className="editorial-note">
                <ShieldCheck size={21} />
                <p>
                  Our medical guides are being prepared for approval.
                  <br />
                  <Link to="/editorial-policy">
                    Read our editorial standards <ArrowRight size={13} />
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </section>
        <section className="content-section questions-section">
          <Heading
            title="Health questions people ask"
            to="/questions"
            label="Explore all questions"
          />
          <div className="question-grid">
            {[
              "Can fatty liver occur in people who do not drink alcohol?",
              "What is the difference between fasting blood sugar and HbA1c?",
              "Can young adults develop high blood pressure?",
              "What does an elevated TSH result mean?",
            ].map((q, i) => (
              <Link to="/search" search={{ q, category: "all" }} key={q}>
                <span className="question-symbol">
                  <CircleHelp size={20} />
                </span>
                <span>{q}</span>
                <ArrowRight size={17} />
              </Link>
            ))}
          </div>
          <p className="fine-print">
            Editorially selected questions. Answers will appear after publication and approval.
          </p>
        </section>
      </div>
      <section className="tests-band">
        <div className="site-width">
          <Heading
            eyebrow="BEYOND THE NUMBERS"
            title="Understand your medical tests"
            to="/tests"
            label="All tests & reports"
          />
          <p className="section-intro">What a test measures. Why it’s used. What to expect.</p>
          <div className="test-grid">
            {[
              "HbA1c",
              "Complete Blood Count",
              "Lipid Profile",
              "Liver Function Test",
              "Thyroid Profile",
              "Vitamin D Test",
            ].map((t) => (
              <Link to="/tests/$test" params={{ test: slugify(t) }} key={t}>
                <TestTube2 size={23} />
                <h3>{t}</h3>
                <span>
                  Explore this test <ArrowRight size={14} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <GlycemicIndexBand />
      <div className="site-width">
        <section className="content-section">
          <Heading title="Health at every stage of life" to="/lifestyle" />
          <div className="age-grid">
            {["Children & teenagers", "Ages 18–25", "Ages 26–40", "Ages 41–60", "Ages 60+"].map(
              (age, i) => (
                <Link
                  to={i === 0 ? "/childrens-health" : i === 4 ? "/senior-health" : "/lifestyle"}
                  key={age}
                >
                  <Users size={25} />
                  <h3>{age}</h3>
                  <ArrowRight size={16} />
                </Link>
              ),
            )}
          </div>
        </section>
        <section className="living-row">
          <div>
            <span className="eyebrow">SMALL HABITS. A BIGGER PICTURE.</span>
            <h2>Healthy living, every day</h2>
            <p>Explore nutrition, movement, sleep, stress and preventive health.</p>
            <Button asChild variant="outline">
              <Link to="/lifestyle">
                Explore healthy living <ArrowRight />
              </Link>
            </Button>
          </div>
          <img
            loading="lazy"
            src={nutrition}
            width={1008}
            height={704}
            alt="Fresh vegetables, berries and whole grains"
          />
        </section>
        <section className="content-section">
          <Heading title="Health around the world" to="/countries" label="Explore countries" />
          <p className="section-intro">
            Local context matters. Discover healthcare information for your part of the world.
          </p>
          <div className="country-grid">
            {countries.map((c, i) => (
              <Link to="/countries/$country" params={{ country: slugify(c) }} key={c}>
                <span className="country-flag">
                  {["🇺🇸", "🇬🇧", "🇮🇳", "🇨🇦", "🇦🇺", "🇦🇪", "🇸🇬"][i]}
                </span>
                {c}
                <ArrowRight size={14} />
              </Link>
            ))}
          </div>
        </section>
        <section className="seasonal-row">
          <Sun size={36} />
          <div>
            <span className="eyebrow">SEASONAL PERSPECTIVES</span>
            <h2>Different seasons. Different health questions.</h2>
            <p>
              Discover regional perspectives on respiratory health, heat, allergies and seasonal
              wellbeing.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link to="/countries">
              Explore by region <ArrowRight />
            </Link>
          </Button>
        </section>
        <section className="content-section">
          <Heading title="Latest from HealthAnswerHub" to="/blog" label="All articles" />
          {latestArticles.length > 0 ? (
            <div className="question-grid">
              {latestArticles.map((article) => (
                <Link key={article.slug} to="/blog/$slug" params={{ slug: article.slug }}>
                  <span>{article.title}</span>
                  <ArrowRight size={16} />
                </Link>
              ))}
            </div>
          ) : (
            <div className="launch-empty">
              <Leaf size={24} />
              <div>
                <h3>Good information is worth getting right.</h3>
                <p>
                  Our first articles are in preparation. Only approved articles will be published
                  here.
                </p>
              </div>
              <Link to="/editorial-policy" className="text-link">
                Our standards <ArrowRight size={15} />
              </Link>
            </div>
          )}
        </section>
      </div>
      <section className="contribute-band">
        <div className="site-width">
          <div>
            <span className="eyebrow">SHARE YOUR EXPERTISE</span>
            <h2>
              Better health information starts
              <br />
              with knowledgeable voices.
            </h2>
            <p>
              Doctors, researchers, dietitians and healthcare professionals:
              <br />
              bring your perspective to HealthAnswerHub.
            </p>
          </div>
          <Button asChild size="lg">
            <Link to="/write-for-us">
              Become a Contributor <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
      <section className="newsletter site-width">
        <div>
          <span className="eyebrow">A LITTLE CLARITY IN YOUR INBOX</span>
          <h2>Health information worth understanding.</h2>
          <p>Our newsletter is in preparation. Subscriptions are not open yet.</p>
        </div>
        <span className="coming-soon">Coming soon</span>
      </section>
    </main>
  );
}
function ArrowUpRightSmall() {
  return <ChevronRight size={12} />;
}
function GlobeIcon() {
  return <Users size={17} />;
}
