// One-off helper: promotes selected draft articles to "published" by filling the
// editorial metadata that isPublishable() requires. Bodies are written separately
// as content/blog/<slug>.md. Re-runnable (idempotent): patches entries in place.
import { readFileSync, writeFileSync } from "node:fs";

const FILE = "content/editorial-drafts.json";

const IMAGES = {
  liver: {
    featuredImage: "/images/liver-editorial.webp",
    featuredImageAlt: "Anatomical model of a human liver on a soft mint-green background",
  },
  bp: {
    featuredImage: "/images/blood-pressure-editorial.webp",
    featuredImageAlt: "A digital blood pressure monitor beside an anatomical heart model",
  },
  metabolic: {
    featuredImage: "/images/nutrition-editorial.webp",
    featuredImageAlt: "Whole grains, leafy greens, avocado and fresh berries arranged on a table",
  },
};

const REF = {
  niddkNafld: {
    title: "Nonalcoholic Fatty Liver Disease (NAFLD) & NASH — NIDDK, National Institutes of Health",
    url: "https://www.niddk.nih.gov/health-information/liver-disease/nafld-nash",
    date: "2025",
  },
  nhsNafld: {
    title: "Non-alcoholic fatty liver disease (NAFLD) — NHS",
    url: "https://www.nhs.uk/conditions/non-alcoholic-fatty-liver-disease/",
    date: "2025",
  },
  mayoNafld: {
    title: "Nonalcoholic fatty liver disease — Mayo Clinic",
    url: "https://www.mayoclinic.org/diseases-conditions/nonalcoholic-fatty-liver-disease/symptoms-causes/syc-20354567",
    date: "2025",
  },
  clevelandFatty: {
    title: "Fatty Liver Disease — Cleveland Clinic",
    url: "https://my.clevelandclinic.org/health/diseases/15831-fatty-liver-disease",
    date: "2025",
  },
  whoHtn: {
    title: "Hypertension — World Health Organization",
    url: "https://www.who.int/news-room/fact-sheets/detail/hypertension",
    date: "2025",
  },
  nhsHtn: {
    title: "High blood pressure (hypertension) — NHS",
    url: "https://www.nhs.uk/conditions/high-blood-pressure-hypertension/",
    date: "2025",
  },
  cdcHtn: {
    title: "About High Blood Pressure — Centers for Disease Control and Prevention",
    url: "https://www.cdc.gov/high-blood-pressure/about/index.html",
    date: "2025",
  },
  ahaBp: {
    title: "Understanding Blood Pressure Readings — American Heart Association",
    url: "https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings",
    date: "2025",
  },
  whoDiabetes: {
    title: "Diabetes — World Health Organization",
    url: "https://www.who.int/news-room/fact-sheets/detail/diabetes",
    date: "2025",
  },
  nhsT2d: {
    title: "Type 2 diabetes — NHS",
    url: "https://www.nhs.uk/conditions/type-2-diabetes/",
    date: "2025",
  },
  cdcT2d: {
    title: "About Type 2 Diabetes — Centers for Disease Control and Prevention",
    url: "https://www.cdc.gov/diabetes/about/about-type-2-diabetes.html",
    date: "2025",
  },
  adaDiagnosis: {
    title: "Diagnosis — American Diabetes Association",
    url: "https://diabetes.org/about-diabetes/diagnosis",
    date: "2025",
  },
  niddkA1c: {
    title: "The A1C Test & Diabetes — NIDDK, National Institutes of Health",
    url: "https://www.niddk.nih.gov/health-information/diagnostic-tests/a1c-test",
    date: "2025",
  },
  adaA1c: {
    title: "Understanding A1C — American Diabetes Association",
    url: "https://diabetes.org/about-diabetes/a1c",
    date: "2025",
  },
  niddkInsulin: {
    title: "Insulin Resistance & Prediabetes — NIDDK, National Institutes of Health",
    url: "https://www.niddk.nih.gov/health-information/diabetes/overview/what-is-diabetes/prediabetes-insulin-resistance",
    date: "2025",
  },
  clevelandInsulin: {
    title: "Insulin Resistance — Cleveland Clinic",
    url: "https://my.clevelandclinic.org/health/diseases/22206-insulin-resistance",
    date: "2025",
  },
  whoPcos: {
    title: "Polycystic ovary syndrome — World Health Organization",
    url: "https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome",
    date: "2025",
  },
  nhsPcos: {
    title: "Polycystic ovary syndrome (PCOS) — NHS",
    url: "https://www.nhs.uk/conditions/polycystic-ovary-syndrome-pcos/",
    date: "2025",
  },
  mayoPcos: {
    title: "Polycystic ovary syndrome (PCOS) — Mayo Clinic",
    url: "https://www.mayoclinic.org/diseases-conditions/pcos/symptoms-causes/syc-20353439",
    date: "2025",
  },
};

// Per-article static metadata. description/seoDescription/tags/readingTime are
// filled from the COPY object below (populated from the writer agents' output).
const PATCHES = {
  "fatty-liver-disease-causes-symptoms-grades-tests-and-treatment-options": {
    category: "liver-health",
    img: IMAGES.liver,
    publishedDate: "2025-09-15",
    references: [REF.niddkNafld, REF.nhsNafld, REF.mayoNafld, REF.clevelandFatty],
    relatedArticles: [
      "grade-1-grade-2-and-grade-3-fatty-liver-explained",
      "can-non-drinkers-develop-fatty-liver",
    ],
  },
  "grade-1-grade-2-and-grade-3-fatty-liver-explained": {
    category: "liver-health",
    img: IMAGES.liver,
    publishedDate: "2025-09-22",
    references: [REF.niddkNafld, REF.nhsNafld, REF.clevelandFatty],
    relatedArticles: [
      "fatty-liver-disease-causes-symptoms-grades-tests-and-treatment-options",
      "can-non-drinkers-develop-fatty-liver",
    ],
  },
  "can-non-drinkers-develop-fatty-liver": {
    category: "liver-health",
    img: IMAGES.liver,
    publishedDate: "2025-09-29",
    references: [REF.niddkNafld, REF.mayoNafld, REF.nhsNafld],
    relatedArticles: [
      "fatty-liver-disease-causes-symptoms-grades-tests-and-treatment-options",
      "grade-1-grade-2-and-grade-3-fatty-liver-explained",
    ],
  },
  "high-blood-pressure-understanding-bp-readings-diagnosis-and-treatment": {
    category: "heart-health",
    img: IMAGES.bp,
    publishedDate: "2025-10-06",
    references: [REF.whoHtn, REF.nhsHtn, REF.cdcHtn, REF.ahaBp],
    relatedArticles: ["understanding-normal-blood-pressure-readings"],
  },
  "understanding-normal-blood-pressure-readings": {
    category: "heart-health",
    img: IMAGES.bp,
    publishedDate: "2025-10-13",
    references: [REF.ahaBp, REF.nhsHtn, REF.cdcHtn],
    relatedArticles: ["high-blood-pressure-understanding-bp-readings-diagnosis-and-treatment"],
  },
  "type-2-diabetes-symptoms-blood-sugar-diagnosis-and-healthcare-options": {
    category: "diabetes",
    img: IMAGES.metabolic,
    publishedDate: "2025-10-20",
    references: [REF.whoDiabetes, REF.nhsT2d, REF.cdcT2d, REF.adaDiagnosis],
    relatedArticles: [
      "hba1c-test-meaning-procedure-and-costs",
      "insulin-resistance-meaning-symptoms-and-tests",
    ],
  },
  "hba1c-test-meaning-procedure-and-costs": {
    category: "diabetes",
    img: IMAGES.metabolic,
    publishedDate: "2025-10-27",
    references: [REF.niddkA1c, REF.adaA1c, REF.nhsT2d],
    relatedArticles: [
      "type-2-diabetes-symptoms-blood-sugar-diagnosis-and-healthcare-options",
      "insulin-resistance-meaning-symptoms-and-tests",
    ],
  },
  "insulin-resistance-meaning-symptoms-and-tests": {
    category: "metabolic-health",
    img: IMAGES.metabolic,
    publishedDate: "2025-11-03",
    references: [REF.niddkInsulin, REF.clevelandInsulin, REF.whoDiabetes],
    relatedArticles: [
      "type-2-diabetes-symptoms-blood-sugar-diagnosis-and-healthcare-options",
      "pcos-and-pcod-symptoms-diagnosis-fertility-and-treatment-options",
    ],
  },
  "pcos-and-pcod-symptoms-diagnosis-fertility-and-treatment-options": {
    category: "womens-health",
    img: IMAGES.metabolic,
    publishedDate: "2025-11-10",
    references: [REF.whoPcos, REF.nhsPcos, REF.mayoPcos],
    relatedArticles: ["insulin-resistance-meaning-symptoms-and-tests"],
  },
};

// Filled from writer-agent output. Keyed by slug.
const COPY = JSON.parse(readFileSync("scripts/blog-copy.json", "utf8"));

const drafts = JSON.parse(readFileSync(FILE, "utf8"));
let patched = 0;
for (const article of drafts) {
  const p = PATCHES[article.slug];
  if (!p) continue;
  const copy = COPY[article.slug];
  if (!copy) throw new Error(`Missing copy for ${article.slug}`);
  Object.assign(article, {
    status: "published",
    category: p.category,
    subcategory: "",
    author: "HealthAnswerHub Editorial Team",
    medicalReviewer: "",
    reviewedDate: "",
    publishedDate: p.publishedDate,
    updatedDate: p.publishedDate,
    language: "en",
    country: "global",
    featuredImage: p.img.featuredImage,
    featuredImageAlt: p.img.featuredImageAlt,
    references: p.references,
    relatedArticles: p.relatedArticles,
    sponsored: false,
    sponsorName: "",
    disclosure: "",
    description: copy.description,
    seoDescription: copy.seoDescription,
    tags: copy.tags,
    readingTime: copy.readingTime,
  });
  patched++;
}

writeFileSync(FILE, JSON.stringify(drafts, null, 2) + "\n");
console.log(`Patched ${patched} articles.`);
