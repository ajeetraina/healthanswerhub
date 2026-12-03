// Dietary guidance shown at the top of each condition page. General educational
// information only — not a personalized meal plan. Keep every entry sourced.
export type DietFood = { food: string; why: string };
export type DietEntry = {
  title: string;
  intro: string;
  eat: DietFood[];
  limit?: string[];
  note?: string;
  source: { title: string; url: string };
};
// Order shown in the sidebar: common conditions first, then nutrient deficiencies.
export const dietOrder = [
  "diabetes",
  "hypertension",
  "heart-health",
  "liver-health",
  "kidney-health",
  "thyroid-health",
  "pcos",
  "iron-deficiency-anaemia",
  "vitamin-d-deficiency",
  "vitamin-b12-deficiency",
] as const;
export const conditionDiet: Record<string, DietEntry> = {
  diabetes: {
    title: "Diabetes",
    intro:
      "Steadier blood sugar comes from fibre-rich, lower-glycaemic meals balanced with protein and healthy fats.",
    eat: [
      { food: "Non-starchy vegetables", why: "High fibre, very little effect on blood sugar" },
      { food: "Whole grains (oats, brown rice, millets)", why: "Fibre slows glucose absorption" },
      { food: "Legumes and lentils", why: "Plant protein plus fibre, low glycaemic index" },
      { food: "Nuts and seeds", why: "Healthy fats that blunt sugar spikes" },
      { food: "Low-GI fruits (berries, apple, guava)", why: "Vitamins with a slower sugar release" },
      { food: "Fatty fish", why: "Omega-3 fats support heart health" },
    ],
    limit: [
      "Sugary drinks, sweets and packaged juices",
      "Refined carbohydrates (white bread, white rice, maida)",
      "Deep-fried and heavily processed foods",
    ],
    source: {
      title: "Eating well with diabetes — American Diabetes Association",
      url: "https://diabetes.org/food-nutrition",
    },
  },
  hypertension: {
    title: "Hypertension (high blood pressure)",
    intro:
      "A DASH-style pattern — rich in potassium and fibre, low in salt — is linked with lower blood pressure.",
    eat: [
      { food: "Leafy greens and vegetables", why: "Potassium helps balance sodium" },
      { food: "Bananas, oranges and berries", why: "Potassium and fibre" },
      { food: "Oats and whole grains", why: "Soluble fibre supports heart health" },
      { food: "Low-fat dairy", why: "Calcium and protein, central to the DASH pattern" },
      { food: "Beetroot", why: "Dietary nitrates may relax blood vessels" },
      { food: "Fatty fish", why: "Omega-3 fats support vascular health" },
    ],
    limit: [
      "Added salt and high-sodium processed foods",
      "Pickles, papad and salty snacks",
      "Processed and cured meats",
      "Excess caffeine and alcohol",
    ],
    source: {
      title: "DASH Eating Plan — National Heart, Lung, and Blood Institute",
      url: "https://www.nhlbi.nih.gov/education/dash-eating-plan",
    },
  },
  "heart-health": {
    title: "Heart health and cholesterol",
    intro:
      "Heart-friendly eating favours soluble fibre, unsaturated fats and plenty of vegetables while easing back on saturated and trans fats.",
    eat: [
      { food: "Oats and barley", why: "Soluble fibre helps lower LDL cholesterol" },
      { food: "Fatty fish (salmon, sardines)", why: "Omega-3 fats support the heart" },
      { food: "Nuts and seeds", why: "Healthy fats and fibre" },
      { food: "Olive oil and avocado", why: "Unsaturated fats in place of saturated fat" },
      { food: "Fruits, vegetables and legumes", why: "Fibre, potassium and antioxidants" },
    ],
    limit: [
      "Trans fats and deep-fried foods",
      "Fatty and processed meats",
      "Sugary foods and drinks",
      "Excess salt",
    ],
    source: {
      title: "The American Heart Association Diet and Lifestyle Recommendations",
      url: "https://www.heart.org/en/healthy-living/healthy-eating/eat-smart/nutrition-basics/aha-diet-and-lifestyle-recommendations",
    },
  },
  "liver-health": {
    title: "Liver health (fatty liver)",
    intro:
      "For fatty liver, the aim is gradual weight loss with whole foods, less added sugar and no alcohol.",
    eat: [
      { food: "Vegetables and leafy greens", why: "Fibre and antioxidants, low in calories" },
      { food: "Whole grains", why: "Fibre supports steadier metabolism" },
      { food: "Unsweetened coffee", why: "Associated with lower liver-disease risk" },
      { food: "Fatty fish", why: "Omega-3 fats may reduce liver fat" },
      { food: "Nuts and legumes", why: "Healthy fats and plant protein" },
    ],
    limit: [
      "Alcohol",
      "Sugary drinks and sweets",
      "Refined carbohydrates",
      "Fried and fast food",
    ],
    source: {
      title: "Nonalcoholic Fatty Liver Disease — NIDDK, National Institutes of Health",
      url: "https://www.niddk.nih.gov/health-information/liver-disease/nafld-nash",
    },
  },
  "kidney-health": {
    title: "Kidney health",
    intro:
      "Kidney diets are highly individual and depend on your stage and blood results — these are general pointers to discuss with a renal dietitian.",
    eat: [
      { food: "Home-cooked, lower-salt meals", why: "Reducing sodium eases the kidneys' workload" },
      { food: "Fruits and vegetables as advised", why: "Nutritious, but some may be limited by potassium needs" },
      { food: "Whole grains", why: "Fibre and steady energy" },
      { food: "Right-sized protein portions", why: "Both too much and too little protein can be a problem" },
    ],
    limit: [
      "Added salt and processed, packaged foods",
      "High-potassium or high-phosphorus foods, if your clinician advises",
      "Excess protein and processed meats",
    ],
    note: "In kidney disease the right foods depend heavily on your stage and lab results. Always confirm your plan with your doctor or a renal dietitian before making changes.",
    source: {
      title: "Eating Right for Chronic Kidney Disease — NIDDK",
      url: "https://www.niddk.nih.gov/health-information/kidney-disease/chronic-kidney-disease-ckd/eating-nutrition",
    },
  },
  "thyroid-health": {
    title: "Thyroid health",
    intro:
      "For an underactive thyroid, getting enough iodine, selenium and zinc from food supports normal thyroid function.",
    eat: [
      { food: "Iodised salt, dairy and eggs", why: "Everyday sources of iodine" },
      { food: "Fish and seafood", why: "Iodine and protein" },
      { food: "Brazil nuts", why: "Rich in selenium" },
      { food: "Whole grains and legumes", why: "Zinc and fibre" },
      { food: "Fruits and vegetables", why: "Antioxidants and overall nutrition" },
    ],
    limit: [
      "Very large amounts of soy around thyroid medication",
      "Highly processed, low-nutrient foods",
    ],
    note: "If you take thyroid medication, keep timing consistent and discuss supplements with your doctor, as some affect absorption.",
    source: {
      title: "Iodine — NIH Office of Dietary Supplements",
      url: "https://ods.od.nih.gov/factsheets/Iodine-Consumer/",
    },
  },
  pcos: {
    title: "PCOS",
    intro:
      "A lower-glycaemic, balanced pattern can help with insulin resistance, which is common in PCOS.",
    eat: [
      { food: "Low-GI whole grains", why: "Slower sugar release supports insulin sensitivity" },
      { food: "Lean protein and eggs", why: "Help with fullness and steady energy" },
      { food: "Leafy greens and vegetables", why: "Fibre and micronutrients" },
      { food: "Berries and whole fruit", why: "Lower-GI vitamin sources" },
      { food: "Nuts, seeds and legumes", why: "Healthy fats, fibre and plant protein" },
    ],
    limit: [
      "Sugary drinks and sweets",
      "Refined carbohydrates",
      "Fried and ultra-processed foods",
    ],
    source: {
      title: "Polycystic ovary syndrome — NHS",
      url: "https://www.nhs.uk/conditions/polycystic-ovary-syndrome-pcos/",
    },
  },
  "iron-deficiency-anaemia": {
    title: "Iron-deficiency anaemia",
    intro:
      "Rebuilding iron stores means eating iron-rich foods and pairing them with vitamin C to improve absorption.",
    eat: [
      { food: "Lean red meat, poultry and fish", why: "Well-absorbed haem iron" },
      { food: "Lentils, beans and chickpeas", why: "Plant (non-haem) iron plus fibre" },
      { food: "Dark leafy greens (spinach)", why: "Iron and folate" },
      { food: "Fortified cereals", why: "Added iron" },
      { food: "Citrus, berries and peppers", why: "Vitamin C boosts iron absorption" },
    ],
    limit: [
      "Tea and coffee with meals (they reduce iron absorption)",
      "Large amounts of calcium-rich foods at the same time as iron",
    ],
    note: "Some people also need iron supplements. Confirm the cause of anaemia and any supplement with your doctor.",
    source: {
      title: "Iron — NIH Office of Dietary Supplements",
      url: "https://ods.od.nih.gov/factsheets/Iron-Consumer/",
    },
  },
  "vitamin-d-deficiency": {
    title: "Vitamin D deficiency",
    intro:
      "Few foods are naturally rich in vitamin D, so sensible sunlight and fortified foods both matter.",
    eat: [
      { food: "Fatty fish (salmon, sardines, mackerel)", why: "Among the best natural sources" },
      { food: "Egg yolks", why: "Contain small amounts of vitamin D" },
      { food: "Fortified milk, plant milks and cereals", why: "Reliable everyday sources" },
      { food: "Certain mushrooms", why: "Provide vitamin D, especially sun-exposed varieties" },
    ],
    note: "Many people with a deficiency need a vitamin D supplement. Ask your doctor about testing and the right dose for you.",
    source: {
      title: "Vitamin D — NIH Office of Dietary Supplements",
      url: "https://ods.od.nih.gov/factsheets/VitaminD-Consumer/",
    },
  },
  "vitamin-b12-deficiency": {
    title: "Vitamin B12 deficiency",
    intro:
      "Vitamin B12 is found mainly in animal foods, so fortified foods and supplements matter for plant-based diets.",
    eat: [
      { food: "Fish, meat and poultry", why: "Naturally rich in B12" },
      { food: "Eggs and dairy", why: "Everyday B12 sources" },
      { food: "Fortified cereals and plant milks", why: "Important for vegetarians and vegans" },
      { food: "Nutritional yeast (fortified)", why: "A plant-based B12 source" },
    ],
    note: "People following vegan diets, and some older adults, often need a B12 supplement. Discuss testing and dosing with your doctor.",
    source: {
      title: "Vitamin B12 — NIH Office of Dietary Supplements",
      url: "https://ods.od.nih.gov/factsheets/VitaminB12-Consumer/",
    },
  },
};
