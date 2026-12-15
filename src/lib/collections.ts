import type { Article } from "./publication";
export const conditionTitles: Record<string, string> = {
  "liver-health": "Liver health",
  diabetes: "Diabetes",
  "heart-health": "Heart health",
  pcos: "PCOS and PCOD",
  "womens-health": "Women’s health",
  "metabolic-health": "Metabolic health",
  hypertension: "Hypertension (high blood pressure)",
  "kidney-health": "Kidney health",
  "thyroid-health": "Thyroid health",
  "iron-deficiency-anaemia": "Iron-deficiency anaemia",
  "vitamin-d-deficiency": "Vitamin D deficiency",
  "vitamin-b12-deficiency": "Vitamin B12 deficiency",
  "respiratory-health": "Respiratory health",
};
export const questions = [
  {
    title: "Can fatty liver occur without drinking alcohol?",
    slug: "can-non-drinkers-develop-fatty-liver",
  },
  { title: "What does an HbA1c result mean?", slug: "hba1c-test-meaning-procedure-and-costs" },
  { title: "What is insulin resistance?", slug: "insulin-resistance-meaning-symptoms-and-tests" },
  {
    title: "What do blood pressure numbers mean?",
    slug: "understanding-normal-blood-pressure-readings",
  },
  {
    title: "What is the difference between PCOS and PCOD?",
    slug: "pcos-and-pcod-symptoms-diagnosis-fertility-and-treatment-options",
  },
  {
    title: "What do fatty liver grades mean?",
    slug: "grade-1-grade-2-and-grade-3-fatty-liver-explained",
  },
];
export function collectionArticles(records: Article[], section: string, detail?: string) {
  if (section === "blog" || (section === "conditions" && !detail) || section === "questions")
    return records;
  const key = detail ?? section;
  if (section === "nutrition" || section === "lifestyle")
    return records.filter((a) => a.slug.includes("diet") || a.category === "nutrition");
  if (key === "heart-health")
    return records.filter((a) => a.slug.includes("blood-pressure") || a.category === key);
  if (key === "diabetes" || key === "metabolic-health")
    return records.filter(
      (a) => /diabetes|hba1c|insulin-resistance/.test(a.slug) || a.category === key,
    );
  if (key === "pcos" || key === "womens-health")
    return records.filter((a) => a.slug.includes("pcos"));
  if (section === "symptoms") return records.filter((a) => a.slug.includes("symptoms"));
  if (section === "medicines" || section === "treatments")
    return records.filter((a) => /treatment|healthcare-options/.test(a.slug));
  if (section === "tests") return records.filter((a) => /test|scan/.test(a.slug));
  return records.filter((a) => a.category === key);
}
export const reports = [
  {
    slug: "hba1c",
    title: "HbA1c",
    summary:
      "Reflects average blood glucose over roughly two to three months. It is different from a single blood glucose reading.",
    source: "https://diabetes.org/about-diabetes/a1c",
    articleSlug: "hba1c-test-meaning-procedure-and-costs",
  },
  {
    slug: "complete-blood-count",
    title: "Complete blood count (CBC)",
    summary:
      "Measures red and white blood cells, platelets, haemoglobin and other blood cell characteristics.",
    source: "https://medlineplus.gov/lab-tests/complete-blood-count-cbc/",
    articleSlug: "",
  },
  {
    slug: "lipid-profile",
    title: "Lipid profile",
    summary:
      "Measures cholesterol and triglycerides. Results help a clinician assess cardiovascular risk alongside other health factors.",
    source: "https://medlineplus.gov/lab-tests/cholesterol-levels/",
    articleSlug: "",
  },
  {
    slug: "liver-function-test",
    title: "Liver function tests",
    summary:
      "A group of blood tests measuring liver enzymes, proteins and other substances. Results need to be interpreted together and in context.",
    source: "https://medlineplus.gov/lab-tests/liver-function-tests/",
    articleSlug: "fatty-liver-disease-causes-symptoms-grades-tests-and-treatment-options",
  },
  {
    slug: "kidney-function-test",
    title: "Kidney function tests",
    summary:
      "Creatinine and estimated glomerular filtration rate (eGFR) help assess how well the kidneys filter waste from blood.",
    source: "https://medlineplus.gov/lab-tests/glomerular-filtration-rate-gfr-test/",
    articleSlug: "",
  },
  {
    slug: "thyroid-profile",
    title: "Thyroid tests",
    summary:
      "TSH measures thyroid-stimulating hormone. A clinician may also request thyroid hormone tests to understand an abnormal result.",
    source: "https://medlineplus.gov/lab-tests/tsh-thyroid-stimulating-hormone-test/",
    articleSlug: "",
  },
] as const;
export function collectionAvailable(records: Article[], section: string, detail?: string) {
  if (section === "tests") return !detail || reports.some((r) => r.slug === detail);
  return collectionArticles(records, section, detail).length > 0;
}
export const publishedCollectionSections = [
  "blog",
  "conditions",
  "questions",
  "symptoms",
  "nutrition",
  "lifestyle",
  "treatments",
  "medicines",
  "womens-health",
  "tests",
];
