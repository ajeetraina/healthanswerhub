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
  {
    title: "Which foods should I avoid with high cholesterol?",
    slug: "how-to-lower-cholesterol-foods-to-eat-and-avoid",
  },
  {
    title: "What are the first signs of pneumonia?",
    slug: "pneumonia-symptoms-causes-and-when-to-see-a-doctor",
  },
  {
    title: "What helps a sore throat at home?",
    slug: "sore-throat-home-remedies-and-when-to-worry",
  },
  {
    title: "Can a UTI go away on its own?",
    slug: "uti-symptoms-causes-home-care-and-when-to-see-a-doctor",
  },
  {
    title: "What causes kidney stones?",
    slug: "kidney-stones-causes-symptoms-and-prevention",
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
/**
 * Medical test explainers rendered at /tests/<slug>/. Every detail field is a
 * paraphrase of the cited `source` page (MedlinePlus / NHS / ADA); add no
 * reference ranges here, because ranges are laboratory-specific.
 */
export type TestReport = {
  slug: string;
  title: string;
  summary: string;
  source: string;
  sourceName: string;
  articleSlug: string;
  measures: string;
  reasons: readonly string[];
  preparation: string;
  results: string;
};
export const reports: readonly TestReport[] = [
  {
    slug: "hba1c",
    title: "HbA1c",
    summary:
      "Reflects average blood glucose over roughly two to three months. It is different from a single blood glucose reading.",
    source: "https://medlineplus.gov/lab-tests/hemoglobin-a1c-hba1c-test/",
    sourceName: "MedlinePlus, US National Library of Medicine",
    articleSlug: "hba1c-test-meaning-procedure-and-costs",
    measures:
      "Your blood glucose changes all the time. An HbA1c (A1C) test gives an average of your blood glucose level over the past two to three months, rather than a reading at a single moment.",
    reasons: [
      "To screen for or help diagnose prediabetes and type 2 diabetes",
      "To monitor how well diabetes is being managed over time",
    ],
    preparation:
      "No fasting is usually needed. Tell your clinician about all the medicines you take, and if you are pregnant, because both can affect the result. Do not stop any medicine unless your clinician tells you to.",
    results:
      "Results are reported as a percentage (or in mmol/mol in some countries). Your clinician interprets the number together with other glucose tests, and may repeat an abnormal result before making a diagnosis.",
  },
  {
    slug: "complete-blood-count",
    title: "Complete blood count (CBC)",
    summary:
      "Measures red and white blood cells, platelets, haemoglobin and other blood cell characteristics.",
    source: "https://medlineplus.gov/lab-tests/complete-blood-count-cbc/",
    sourceName: "MedlinePlus, US National Library of Medicine",
    articleSlug: "iron-deficiency-anaemia-symptoms-causes-tests-and-treatment",
    measures:
      "A CBC (also called a full blood count) measures red blood cells, white blood cells, platelets, haemoglobin, haematocrit (the share of blood made up of red cells) and the average size of red cells (MCV).",
    reasons: [
      "As part of a routine check-up",
      "To help diagnose blood conditions, infections or immune system disorders",
      "To monitor conditions or treatments that affect blood cell counts, such as anaemia",
    ],
    preparation:
      "Usually no special preparation is needed. If other tests are taken from the same sample you may be asked to fast for a few hours.",
    results:
      "Abnormal red cell, haemoglobin or haematocrit levels may point to dehydration, anaemia or too little iron, among other causes. A single out-of-range value often needs repeating or further tests before it means anything.",
  },
  {
    slug: "lipid-profile",
    title: "Lipid profile",
    summary:
      "Measures cholesterol and triglycerides. Results help a clinician assess cardiovascular risk alongside other health factors.",
    source: "https://medlineplus.gov/lab-tests/cholesterol-levels/",
    sourceName: "MedlinePlus, US National Library of Medicine",
    articleSlug: "how-to-lower-cholesterol-foods-to-eat-and-avoid",
    measures:
      "A lipid profile (lipid panel or cholesterol test) measures total cholesterol, LDL (“bad”) cholesterol, HDL (“good”) cholesterol and triglycerides, a type of fat in the blood.",
    reasons: [
      "As part of a routine check-up; how often depends on age, risk factors and family history",
      "To estimate your risk of heart disease and stroke",
      "To check how well lifestyle changes or treatment are lowering cholesterol",
    ],
    preparation:
      "You may be asked to fast (no food or drink except water) for 9 to 12 hours, which is why the test is often done in the morning. Follow the instructions your clinician or lab gives you.",
    results:
      "In general, lower LDL and higher HDL are better for heart health. Your clinician reads the numbers alongside blood pressure, smoking, diabetes and family history rather than in isolation.",
  },
  {
    slug: "liver-function-test",
    title: "Liver function tests",
    summary:
      "A group of blood tests measuring liver enzymes, proteins and other substances. Results need to be interpreted together and in context.",
    source: "https://medlineplus.gov/lab-tests/liver-function-tests/",
    sourceName: "MedlinePlus, US National Library of Medicine",
    articleSlug: "fatty-liver-disease-causes-symptoms-grades-tests-and-treatment-options",
    measures:
      "Liver function tests (LFTs) measure liver enzymes such as ALT and AST, proteins such as albumin, and bilirubin. Many of them are included in a routine comprehensive metabolic panel.",
    reasons: [
      "As part of a routine check-up",
      "If you have symptoms of liver problems, such as jaundice, dark urine, belly swelling or tiredness",
      "If you are at higher risk, for example with diabetes, obesity, heavy alcohol use or hepatitis exposure",
      "To monitor known liver disease or medicines that can affect the liver",
    ],
    preparation:
      "You may need to fast for 10 to 12 hours. Some medicines affect results, so tell your clinician what you take, but do not stop any medicine unless told to.",
    results:
      "Abnormal liver test results are often complicated to interpret. Your clinician looks at the pattern across several results, and may repeat tests or order imaging before drawing conclusions.",
  },
  {
    slug: "kidney-function-test",
    title: "Kidney function tests",
    summary:
      "Creatinine and estimated glomerular filtration rate (eGFR) help assess how well the kidneys filter waste from blood.",
    source: "https://medlineplus.gov/lab-tests/glomerular-filtration-rate-gfr-test/",
    sourceName: "MedlinePlus, US National Library of Medicine",
    articleSlug: "hypertension-and-kidney-disease",
    measures:
      "eGFR is calculated from the creatinine (or cystatin C) level in your blood and estimates how much blood your kidneys filter each minute.",
    reasons: [
      "As part of a routine check-up, often within a basic metabolic panel",
      "To screen for kidney disease, which usually causes no symptoms early on",
      "If you have diabetes, high blood pressure, heart disease, a family history of kidney disease or are over 60",
      "To monitor kidney disease or medicines that can affect the kidneys",
    ],
    preparation:
      "You may be asked to fast or avoid certain foods, such as meat, for several hours, because they can affect the result. Tell your clinician about any medicines you take.",
    results:
      "eGFR is an estimate and is not perfect. A low value is usually confirmed with repeat tests, and often a urine test for protein, before kidney disease is diagnosed.",
  },
  {
    slug: "thyroid-profile",
    title: "Thyroid tests",
    summary:
      "TSH measures thyroid-stimulating hormone. A clinician may also request thyroid hormone tests to understand an abnormal result.",
    source: "https://medlineplus.gov/lab-tests/tsh-thyroid-stimulating-hormone-test/",
    sourceName: "MedlinePlus, US National Library of Medicine",
    articleSlug: "hypothyroidism-symptoms-causes-tests-and-treatment",
    measures:
      "TSH is made by the pituitary gland and tells the thyroid how much hormone to produce. When thyroid hormone is low, TSH rises; when it is high, TSH falls.",
    reasons: [
      "If you have symptoms of an overactive thyroid, such as weight loss, a fast heartbeat or feeling shaky",
      "If you have symptoms of an underactive thyroid, such as tiredness, weight gain or feeling cold",
      "To monitor people taking thyroid hormone medicine",
    ],
    preparation:
      "Some medicines affect results, so tell your clinician what you take, but do not stop any medicine unless told to. If other blood tests are ordered at the same time you may need to fast.",
    results:
      "TSH shows whether the thyroid is making too much or too little hormone, but not why. An abnormal result is usually followed by other thyroid tests, such as T4 and T3.",
  },
  {
    slug: "fasting-blood-sugar",
    title: "Fasting blood sugar (glucose)",
    summary:
      "Measures the amount of glucose in your blood after not eating for at least eight hours. Used to screen for and monitor prediabetes and diabetes.",
    source: "https://medlineplus.gov/lab-tests/blood-glucose-test/",
    sourceName: "MedlinePlus, US National Library of Medicine",
    articleSlug: "normal-blood-sugar-levels-explained",
    measures:
      "A blood glucose test measures glucose, the body’s main source of energy, in your blood. A fasting test measures it after an overnight fast, so food you have just eaten does not affect the result.",
    reasons: [
      "As part of a routine check-up (basic or comprehensive metabolic panel)",
      "To screen for prediabetes and type 2 diabetes, especially if you have risk factors",
      "If you have symptoms of high or low blood sugar",
      "To monitor diabetes",
    ],
    preparation:
      "For a fasting glucose test you need to fast for at least eight hours before the test. Ask your clinician whether you need to fast if the test is part of a wider panel.",
    results:
      "A higher-than-normal result may mean you have, or are at risk of, prediabetes or diabetes. Diagnosis usually needs a repeat test or another test, such as HbA1c.",
  },
  {
    slug: "vitamin-d-test",
    title: "Vitamin D test",
    summary:
      "Measures 25-hydroxyvitamin D, the main form of vitamin D in the blood, to check whether you have enough for healthy bones and muscles.",
    source: "https://medlineplus.gov/lab-tests/vitamin-d-test/",
    sourceName: "MedlinePlus, US National Library of Medicine",
    articleSlug: "",
    measures:
      "Most vitamin D tests measure 25-hydroxyvitamin D, written 25(OH)D, which is the most accurate way to see if you have enough vitamin D. Results may be shown as total vitamin D or as vitamin D2 and D3.",
    reasons: [
      "If you have a condition linked to low vitamin D, such as osteoporosis, osteomalacia or rickets",
      "If you have bone pain, muscle weakness or fractures",
      "If you have a high risk of deficiency, for example little sun exposure or conditions that affect absorption",
    ],
    preparation:
      "No special preparation is needed. Tell your clinician about any vitamins, supplements and medicines you take, because they can affect the result.",
    results:
      "Total vitamin D is the number that matters. A low result may mean you need more sunlight, food sources or a supplement; your clinician will advise on what suits you.",
  },
  {
    slug: "vitamin-b12-test",
    title: "Vitamin B12 test",
    summary:
      "Measures vitamin B12 in the blood, often together with folate, when symptoms suggest a deficiency such as tiredness or tingling hands and feet.",
    source: "https://medlineplus.gov/lab-tests/vitamin-b-test/",
    sourceName: "MedlinePlus, US National Library of Medicine",
    articleSlug: "vitamin-b12-deficiency-symptoms-causes-tests-and-treatment",
    measures:
      "Vitamin B12 helps keep your nerves and blood cells healthy. B12 and folate (B9) are often measured together in a vitamin B12 and folate test.",
    reasons: [
      "If you have symptoms that could mean low B12, such as tiredness, weight loss, or numb or tingling hands and feet",
      "If a blood count shows anaemia with large red blood cells",
      "If you have a higher risk, such as a vegan diet or conditions affecting absorption",
    ],
    preparation:
      "You may need to fast for several hours before a vitamin B blood test. Your clinician or lab will tell you.",
    results:
      "If you are low in B12, further tests may be needed to find out why. If levels are normal but symptoms continue, your clinician may look for other causes.",
  },
  {
    slug: "ferritin-test",
    title: "Ferritin and iron tests",
    summary:
      "Ferritin shows how much iron your body has stored. It is often ordered with other iron tests to check for iron-deficiency anaemia or iron overload.",
    source: "https://medlineplus.gov/lab-tests/ferritin-blood-test/",
    sourceName: "MedlinePlus, US National Library of Medicine",
    articleSlug: "iron-deficiency-anaemia-symptoms-causes-tests-and-treatment",
    measures:
      "Ferritin is a protein that binds and stores iron. A ferritin blood test shows how much iron you have stored, and is often done as part of a group of iron tests.",
    reasons: [
      "If you have symptoms of low iron, such as tiredness, shortness of breath, dizziness or pale skin",
      "If you have symptoms of too much iron, such as joint pain, belly pain or tiredness",
      "To monitor long-term conditions that affect iron levels",
    ],
    preparation:
      "You may be asked to fast for 12 hours, and the test is usually done in the morning.",
    results:
      "Low ferritin may mean iron-deficiency anaemia or another condition related to low iron. Ferritin can also rise with inflammation or liver disease, so it is read alongside other results.",
  },
  {
    slug: "urine-test",
    title: "Urine test (urinalysis)",
    summary:
      "Checks the appearance, chemistry and microscopic content of a urine sample. Used to screen for kidney disease and diabetes and to help diagnose urinary tract infections.",
    source: "https://medlineplus.gov/ency/article/003579.htm",
    sourceName: "MedlinePlus Medical Encyclopedia",
    articleSlug: "uti-symptoms-causes-home-care-and-when-to-see-a-doctor",
    measures:
      "A urinalysis looks at urine in three ways: its colour and clarity, a dipstick chemical test (for example glucose, protein, ketones, blood and pH), and a microscope check for cells, crystals, casts and bacteria.",
    reasons: [
      "As part of a routine check-up to look for early signs of disease",
      "If you have signs of diabetes or kidney disease, or to monitor them",
      "To check for blood in the urine",
      "To help diagnose a urinary tract infection",
    ],
    preparation:
      "You will be told what kind of sample is needed, usually a clean-catch (midstream) sample. Some medicines and foods change urine colour without meaning disease, so tell your clinician what you take.",
    results:
      "Glucose, ketones, protein and bilirubin are usually not detectable in urine. Finding them, or blood, white cells or bacteria, may need further tests such as a urine culture.",
  },
  {
    slug: "chest-x-ray",
    title: "Chest X-ray",
    summary:
      "An imaging test of the lungs, heart and chest wall. Commonly used when someone has a persistent cough, breathing difficulty or suspected pneumonia.",
    source: "https://medlineplus.gov/ency/article/003804.htm",
    sourceName: "MedlinePlus Medical Encyclopedia",
    articleSlug: "pneumonia-symptoms-causes-and-when-to-see-a-doctor",
    measures:
      "A chest X-ray takes pictures of the lungs, heart, large blood vessels, ribs and spine. Usually two images are taken, one facing the machine and one from the side.",
    reasons: [
      "A persistent cough, coughing up blood, or difficulty breathing",
      "Fever with chest symptoms, for example when pneumonia is suspected",
      "Chest pain from an injury or a possible heart problem",
      "To follow up a change seen on an earlier X-ray",
    ],
    preparation:
      "Tell the staff if you are, or could be, pregnant. Chest X-rays are generally avoided in pregnancy and special precautions are taken if one is needed.",
    results:
      "A radiologist reports on the images. Findings can include pneumonia, fluid around the lungs, a collapsed lung, scarring, or changes in heart size. Many findings need further tests to explain.",
  },
];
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
