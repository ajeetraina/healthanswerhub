#!/usr/bin/env python3
"""Promote the 21 planned lifestyle-disease drafts to published.

Reads each body from content/blog/<slug>.md, merges editorial copy from
scripts/blog-copy-new.json, and fills the metadata isPublishable() requires
(category, image, dates, verified references, related links, canonical URL).
Idempotent: patches entries in editorial-drafts.json in place by slug.
"""
import json, math, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DRAFTS = os.path.join(ROOT, "content/editorial-drafts.json")
COPY = json.load(open(os.path.join(ROOT, "scripts/blog-copy-new.json")))

# Verified authoritative sources (URLs reused from scripts/publish-blog.mjs).
REF = {
    "niddkNafld": ("Nonalcoholic Fatty Liver Disease (NAFLD) & NASH — NIDDK, National Institutes of Health", "https://www.niddk.nih.gov/health-information/liver-disease/nafld-nash"),
    "nhsNafld": ("Non-alcoholic fatty liver disease (NAFLD) — NHS", "https://www.nhs.uk/conditions/non-alcoholic-fatty-liver-disease/"),
    "mayoNafld": ("Nonalcoholic fatty liver disease — Mayo Clinic", "https://www.mayoclinic.org/diseases-conditions/nonalcoholic-fatty-liver-disease/symptoms-causes/syc-20354567"),
    "clevelandFatty": ("Fatty Liver Disease — Cleveland Clinic", "https://my.clevelandclinic.org/health/diseases/15831-fatty-liver-disease"),
    "whoHtn": ("Hypertension — World Health Organization", "https://www.who.int/news-room/fact-sheets/detail/hypertension"),
    "nhsHtn": ("High blood pressure (hypertension) — NHS", "https://www.nhs.uk/conditions/high-blood-pressure-hypertension/"),
    "cdcHtn": ("About High Blood Pressure — Centers for Disease Control and Prevention", "https://www.cdc.gov/high-blood-pressure/about/index.html"),
    "ahaBp": ("Understanding Blood Pressure Readings — American Heart Association", "https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings"),
    "whoDiabetes": ("Diabetes — World Health Organization", "https://www.who.int/news-room/fact-sheets/detail/diabetes"),
    "nhsT2d": ("Type 2 diabetes — NHS", "https://www.nhs.uk/conditions/type-2-diabetes/"),
    "adaDiagnosis": ("Diagnosis — American Diabetes Association", "https://diabetes.org/about-diabetes/diagnosis"),
    "niddkA1c": ("The A1C Test & Diabetes — NIDDK, National Institutes of Health", "https://www.niddk.nih.gov/health-information/diagnostic-tests/a1c-test"),
    "niddkInsulin": ("Insulin Resistance & Prediabetes — NIDDK, National Institutes of Health", "https://www.niddk.nih.gov/health-information/diabetes/overview/what-is-diabetes/prediabetes-insulin-resistance"),
    "clevelandInsulin": ("Insulin Resistance — Cleveland Clinic", "https://my.clevelandclinic.org/health/diseases/22206-insulin-resistance"),
    "whoPcos": ("Polycystic ovary syndrome — World Health Organization", "https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome"),
    "nhsPcos": ("Polycystic ovary syndrome (PCOS) — NHS", "https://www.nhs.uk/conditions/polycystic-ovary-syndrome-pcos/"),
    "mayoPcos": ("Polycystic ovary syndrome (PCOS) — Mayo Clinic", "https://www.mayoclinic.org/diseases-conditions/pcos/symptoms-causes/syc-20353439"),
    "whoObesity": ("Obesity and overweight — World Health Organization", "https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight"),
    "nhsObesity": ("Obesity — NHS", "https://www.nhs.uk/conditions/obesity/"),
}

IMG = {
    "liver": ("/images/liver-editorial.webp", "Anatomical model of a human liver on a soft mint-green background"),
    "liverWeight": ("/images/fatty-liver-weight-loss-strategies.webp", "Infographic showing weight-loss strategies that help reverse fatty liver"),
    "gut": ("/images/resistant-starch-gut-health.webp", "Infographic on resistant starch and gut health"),
    "nutrition": ("/images/nutrition-editorial.webp", "Whole grains, leafy greens, avocado and fresh berries arranged on a table"),
    "glucose": ("/images/glucose-cost-of-poor-sleep.webp", "Infographic on how blood glucose levels are measured and tracked over time"),
    "fruitsGi": ("/images/fruits-glycemic-index.webp", "Infographic comparing the glycemic index of common fruits"),
    "diabFoods": ("/images/diabetes-favourite-foods.webp", "Infographic of diabetes-friendly everyday foods and portion choices"),
    "snacks": ("/images/gluten-free-snacks-evening.webp", "Infographic of balanced, blood-sugar-friendly snack options"),
    "bp": ("/images/blood-pressure-editorial.webp", "A digital blood pressure monitor beside an anatomical heart model"),
}

# slug -> (category, image-key, publishedDate, [ref-keys], [relatedArticles])
META = {
    "fibroscan-test-procedure-results-and-costs": ("liver-health", "liver", "2026-12-09", ["niddkNafld", "nhsNafld", "clevelandFatty"], ["fatty-liver-disease-causes-symptoms-grades-tests-and-treatment-options", "grade-1-grade-2-and-grade-3-fatty-liver-explained"]),
    "fatty-liver-and-nutrition-what-research-says": ("liver-health", "gut", "2026-12-09", ["nhsNafld", "mayoNafld", "niddkNafld"], ["fatty-liver-disease-causes-symptoms-grades-tests-and-treatment-options", "diabetes-diet-foods-to-eat-and-common-questions"]),
    "fatty-liver-and-diabetes-understanding-the-connection": ("liver-health", "liverWeight", "2026-12-09", ["niddkNafld", "whoDiabetes", "clevelandFatty"], ["fatty-liver-disease-causes-symptoms-grades-tests-and-treatment-options", "insulin-resistance-meaning-symptoms-and-tests"]),
    "normal-blood-sugar-levels-explained": ("diabetes", "glucose", "2026-12-09", ["niddkA1c", "adaDiagnosis", "nhsT2d"], ["hba1c-test-meaning-procedure-and-costs", "type-2-diabetes-symptoms-blood-sugar-diagnosis-and-healthcare-options"]),
    "prediabetes-vs-diabetes": ("diabetes", "fruitsGi", "2026-12-09", ["niddkInsulin", "nhsT2d", "whoDiabetes"], ["type-2-diabetes-symptoms-blood-sugar-diagnosis-and-healthcare-options", "insulin-resistance-meaning-symptoms-and-tests"]),
    "diabetes-and-carbohydrates-understanding-food-choices": ("diabetes", "diabFoods", "2026-12-09", ["nhsT2d", "adaDiagnosis", "whoDiabetes"], ["diabetes-diet-foods-to-eat-and-common-questions", "normal-blood-sugar-levels-explained"]),
    "diabetes-and-health-insurance": ("diabetes", "nutrition", "2026-12-09", ["whoDiabetes", "nhsT2d"], ["type-2-diabetes-symptoms-blood-sugar-diagnosis-and-healthcare-options"]),
    "obesity-and-insulin-resistance-understanding-metabolic-health": ("metabolic-health", "nutrition", "2026-12-09", ["niddkInsulin", "whoObesity", "clevelandInsulin"], ["insulin-resistance-meaning-symptoms-and-tests", "belly-fat-and-metabolic-health-risks"]),
    "bmi-vs-waist-circumference": ("metabolic-health", "snacks", "2026-12-09", ["whoObesity", "nhsObesity"], ["belly-fat-and-metabolic-health-risks", "obesity-and-insulin-resistance-understanding-metabolic-health"]),
    "belly-fat-and-metabolic-health-risks": ("metabolic-health", "liverWeight", "2026-12-09", ["whoObesity", "niddkInsulin", "nhsObesity"], ["bmi-vs-waist-circumference", "obesity-and-insulin-resistance-understanding-metabolic-health"]),
    "glp-1-treatments-medical-considerations": ("metabolic-health", "gut", "2026-12-09", ["nhsT2d", "whoDiabetes", "nhsObesity"], ["medical-weight-management-vs-bariatric-surgery", "obesity-and-insulin-resistance-understanding-metabolic-health"]),
    "medical-weight-management-vs-bariatric-surgery": ("metabolic-health", "fruitsGi", "2026-12-09", ["whoObesity", "nhsObesity"], ["glp-1-treatments-medical-considerations", "belly-fat-and-metabolic-health-risks"]),
    "pcos-vs-pcod-understanding-the-terminology": ("womens-health", "snacks", "2026-12-09", ["whoPcos", "nhsPcos", "mayoPcos"], ["pcos-and-pcod-symptoms-diagnosis-fertility-and-treatment-options", "pcos-diagnostic-tests"]),
    "pcos-diagnostic-tests": ("womens-health", "nutrition", "2026-12-09", ["nhsPcos", "mayoPcos", "whoPcos"], ["pcos-vs-pcod-understanding-the-terminology", "pcos-and-pcod-symptoms-diagnosis-fertility-and-treatment-options"]),
    "pcos-and-irregular-periods": ("womens-health", "fruitsGi", "2026-12-09", ["nhsPcos", "whoPcos"], ["pcos-and-insulin-resistance", "pcos-and-pcod-symptoms-diagnosis-fertility-and-treatment-options"]),
    "pcos-and-insulin-resistance": ("womens-health", "glucose", "2026-12-09", ["whoPcos", "niddkInsulin", "nhsPcos"], ["insulin-resistance-meaning-symptoms-and-tests", "pcos-and-irregular-periods"]),
    "pregnancy-and-pcos-understanding-fertility-consultations": ("womens-health", "diabFoods", "2026-12-09", ["nhsPcos", "whoPcos", "mayoPcos"], ["pcos-and-pcod-symptoms-diagnosis-fertility-and-treatment-options", "pcos-and-irregular-periods"]),
    "digital-vs-manual-blood-pressure-monitors": ("heart-health", "bp", "2026-12-09", ["ahaBp", "nhsHtn", "cdcHtn"], ["understanding-normal-blood-pressure-readings", "high-blood-pressure-understanding-bp-readings-diagnosis-and-treatment"]),
    "why-blood-pressure-readings-change": ("heart-health", "bp", "2026-12-09", ["ahaBp", "nhsHtn"], ["understanding-normal-blood-pressure-readings", "digital-vs-manual-blood-pressure-monitors"]),
    "hypertension-and-kidney-disease": ("heart-health", "bp", "2026-12-09", ["whoHtn", "nhsHtn", "cdcHtn"], ["high-blood-pressure-understanding-bp-readings-diagnosis-and-treatment", "understanding-normal-blood-pressure-readings"]),
    "high-blood-pressure-and-health-insurance": ("heart-health", "bp", "2026-12-09", ["whoHtn", "nhsHtn"], ["high-blood-pressure-understanding-bp-readings-diagnosis-and-treatment"]),
}

drafts = json.load(open(DRAFTS))
by_slug = {e["slug"]: e for e in drafts}
patched = 0
for slug, (cat, imgkey, date, refkeys, related) in META.items():
    entry = by_slug.get(slug)
    if entry is None:
        raise SystemExit(f"No draft entry for {slug}")
    copy = COPY[slug]
    body = open(os.path.join(ROOT, f"content/blog/{slug}.md")).read().strip()
    if not body:
        raise SystemExit(f"Empty body for {slug}")
    words = len(body.split())
    img = IMG[imgkey]
    entry.update({
        "status": "published",
        "category": cat,
        "subcategory": "",
        "author": "HealthAnswerHub Editorial Team",
        "medicalReviewer": "",
        "reviewedDate": "",
        "publishedDate": date,
        "updatedDate": date,
        "language": "en",
        "country": "global",
        "featuredImage": img[0],
        "featuredImageAlt": img[1],
        "references": [{"title": REF[k][0], "url": REF[k][1], "date": "2025"} for k in refkeys],
        "relatedArticles": related,
        "sponsored": False,
        "sponsorName": "",
        "disclosure": "",
        "canonicalUrl": f"https://healthanswerhub.com/blog/{slug}/",
        "description": copy["description"],
        "seoTitle": copy["seoTitle"],
        "seoDescription": copy["seoDescription"],
        "tags": copy["tags"],
        "readingTime": max(1, round(words / 200)),
        "body": body,
    })
    patched += 1

json.dump(drafts, open(DRAFTS, "w"), indent=2, ensure_ascii=False)
open(DRAFTS, "a").write("\n")
print(f"Patched and published {patched} articles.")
