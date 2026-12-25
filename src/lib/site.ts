export const site = {
  name: "HealthAnswerHub",
  origin: "https://healthanswerhub.com",
  contactEmail: "healthanswerhub@gmail.com",
  newsletterUrl: "",
  languages: ["English", "Hindi", "Spanish", "French", "Arabic", "German"],
};
export const topics = [
  ["Diabetes", "diabetes", "drop"],
  ["Heart Health", "heart-health", "heart"],
  ["Liver Health", "liver-health", "liver"],
  ["Kidney Health", "kidney-health", "kidney"],
  ["Cancer", "cancer", "ribbon"],
  ["Women’s Health", "womens-health", "woman"],
  ["Men’s Health", "mens-health", "man"],
  ["Mental Health", "mental-health", "brain"],
  ["Children’s Health", "childrens-health", "baby"],
  ["Senior Health", "senior-health", "person"],
  ["Thyroid Health", "thyroid-health", "activity"],
  ["Metabolic Health", "metabolic-health", "scale"],
  ["Respiratory Health", "respiratory-health", "wind"],
  ["Digestive Health", "digestive-health", "gut"],
  ["Bone & Joint Health", "bone-joint-health", "bone"],
  ["Nutrition & Deficiencies", "nutrition", "leaf"],
] as const;
export const countries = [
  "United States",
  "United Kingdom",
  "India",
  "Canada",
  "Australia",
  "UAE",
  "Singapore",
];
export const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export const nav = [
  ["Conditions", "/conditions"],
  ["Symptoms", "/symptoms"],
  ["Tests", "/tests"],
  ["Nutrition", "/nutrition"],
  ["Tools", "/tools"],
  ["Blog", "/blog"],
] as const;
export const pageTitles: Record<string, string> = {
  conditions: "Health Conditions",
  symptoms: "Symptoms",
  tests: "Tests & Reports",
  treatments: "Treatments",
  lifestyle: "Healthy Living",
  nutrition: "Nutrition & Deficiencies",
  "mental-health": "Mental Health",
  "womens-health": "Women’s Health",
  "mens-health": "Men’s Health",
  "childrens-health": "Children’s Health",
  "senior-health": "Senior Health",
  questions: "Your Health Questions",
  "healthcare-costs": "Healthcare Costs",
  countries: "Health Around the World",
  news: "Health News",
  blog: "Latest Health Articles",
  authors: "Our Contributors",
  "medical-reviewers": "Medical Reviewers",
  about: "About HealthAnswerHub",
  contact: "Contact HealthAnswerHub",
  "write-for-us": "Health Write for Us — Contribute to HealthAnswerHub",
  advertise: "Connect Your Healthcare Brand With an Informed Global Audience",
  "editorial-policy": "Editorial Standards",
  "medical-review-policy": "Medical Review Policy",
  "fact-checking-policy": "Fact-Checking Policy",
  "corrections-policy": "Corrections Policy",
  "advertising-policy": "Advertising & Sponsorship Policy",
  "medical-disclaimer": "Medical Disclaimer",
  "privacy-policy": "Privacy Policy",
  terms: "Terms of Use",
};
export const policies: Record<string, string[]> = {
  about: [
    "Your Health Questions. Evidence-Based Answers.",
    "HealthAnswerHub is an independent educational health publication for a global audience. We are building a library that helps readers discover, understand and explore reliable information in simple language.",
    "We are not a hospital booking service, pharmacy, telemedicine platform, diagnostic service or personalized treatment engine. Every article lists its sources so you can check them yourself.",
  ],
  "editorial-policy": [
    "Our commitment to reliable information",
    "Medical content must be checked against authoritative, traceable sources before publication. Drafts and pending-review articles are not included in public search, article listings or feeds.",
    "We distinguish editorial review from medical review. A medical review label appears only after an identified, qualified reviewer has actually reviewed the content. We do not claim that our unpublished guides are reviewed.",
    "Sources, publication dates, updates, commercial disclosures and corrections must be clearly identified. No miracle cures, fake testimonials or unsupported medical claims are accepted.",
  ],
  "medical-review-policy": [
    "Medical review is a documented process",
    "Where a medical review is required, a qualified professional must examine the article for accuracy, evidence, balance and appropriate health warnings. Their real name, relevant credentials and review date must be recorded.",
    "No reviewer profiles or medical review badges are displayed until those details have been verified. An editorial check is not equivalent to a medical review.",
  ],
  "fact-checking-policy": [
    "Evidence before publication",
    "Health claims require references to authoritative medical bodies, current clinical guidance or relevant peer-reviewed research. Citations must match the claim and be accessible to readers.",
    "Editors must evaluate source quality, publication date, limitations and country-specific context. Generated text is not a source of evidence.",
  ],
  "corrections-policy": [
    "Accuracy is an ongoing responsibility",
    "Readers can report a factual error through our contact page. Include the page title, the claim in question and supporting evidence.",
    "Confirmed substantive errors should be corrected transparently, with an updated date and a correction note. A submission address must be configured before reports can be sent.",
  ],
  "advertising-policy": [
    "Editorial independence comes first",
    'Sponsored educational content must be clearly labelled and disclose the sponsor and commercial relationship. Paid external links must use rel="sponsored".',
    "Sponsorship does not buy clinical claims, favorable conclusions or guaranteed search rankings. We do not sell dofollow backlinks or publish misleading supplement promotions.",
  ],
  "medical-disclaimer": [
    "Information, not a diagnosis",
    "HealthAnswerHub provides educational health information and does not replace professional medical advice, diagnosis or treatment. Always discuss personal health concerns with a qualified healthcare professional.",
    "Do not delay seeking medical care because of something you read here. In an emergency, contact your local emergency service. Healthcare guidance and services vary by country.",
  ],
  "privacy-policy": [
    "Your privacy",
    "This website does not currently use a mailing service, account system or third-party analytics. Health searches run against a local content index and are not sent to analytics providers.",
    "Search terms may appear in the URL and browser history. Do not enter private medical details. Email inquiry preparation happens on your device; sending through your email provider is subject to that provider’s policies.",
    "Before adding analytics or newsletter services, this policy must be updated with the actual providers, retention practices and required consent controls.",
  ],
  terms: [
    "Using HealthAnswerHub",
    "This website is provided for general educational information, not individual medical decision-making. Readers are responsible for consulting appropriate healthcare professionals.",
    "Do not reproduce submitted content without permission or use the site to distribute unlawful, plagiarized or misleading material. Contributions remain subject to editorial approval.",
  ],
};
const TITLE_SUFFIX = " | HealthAnswerHub";
const MAX_TITLE_LENGTH = 60;
/** Adds the brand only when it fits, so search results do not cut off the topic. */
export function pageTitle(title: string) {
  const branded = `${title}${TITLE_SUFFIX}`;
  return branded.length <= MAX_TITLE_LENGTH ? branded : title;
}
export function pageHead(
  path: string,
  title: string,
  description: string,
  noindex = false,
  image?: string,
) {
  const canonical = `${site.origin}${path === "/" ? "/" : `${path.replace(/\/$/, "")}/`}`;
  const imageUrl = image
    ? image.startsWith("http")
      ? image
      : `${site.origin}${image}`
    : `${site.origin}/health-sharing-template.png`;
  return {
    meta: [
      { title: pageTitle(title) },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | HealthAnswerHub` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: canonical },
      { property: "og:image", content: imageUrl },
      { property: "og:image:alt", content: `${title} — HealthAnswerHub` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: imageUrl },
      ...(noindex ? [{ name: "robots", content: "noindex, follow" }] : []),
    ],
    links: [
      {
        rel: "canonical",
        href: `${site.origin}${path === "/" ? "/" : `${path.replace(/\/$/, "")}/`}`,
      },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: site.origin + "/" },
            ...(path === "/"
              ? []
              : [
                  { "@type": "ListItem", position: 2, name: title, item: site.origin + path + "/" },
                ]),
          ],
        }),
      },
    ],
  };
}
