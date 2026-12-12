# Build HealthAnswerHub.com — A Global Health Information and Answer Platform

## 1. Project vision

Build a modern, production-ready, SEO-first and GEO-first global healthcare information portal called **HealthAnswerHub**.

Domain: https://healthanswerhub.com

Tagline: **Your Health Questions. Evidence-Based Answers.**

HealthAnswerHub is an independent health information and educational platform covering lifestyle diseases, chronic diseases, serious medical conditions, symptoms, diagnostic tests, healthcare costs, nutrition and healthy living.

The platform should help people discover, understand and explore reliable healthcare information in simple language.

It is NOT:

- A hospital booking platform.
- A telemedicine platform.
- An online pharmacy.
- A medical diagnosis service.
- A treatment recommendation engine.

The primary business model is:

- Healthcare guest posts.
- Sponsored educational articles.
- Healthcare brand partnerships.
- Expert contributions.
- Clearly disclosed advertising.
- Potential future newsletter sponsorships.

The website must be designed for global audiences, including India, the United States, United Kingdom, Canada, Australia, Europe, UAE and Southeast Asia.

## 2. Technology and deployment requirements

Build a lightweight, scalable, GitHub-ready frontend.

Preferred architecture:

- Next.js with TypeScript.
- Tailwind CSS.
- shadcn/ui components where compatible.
- Markdown or MDX-based content management.
- Static site generation wherever possible.
- Reusable, modular components.
- Lucide icons.
- Cloudflare Pages-compatible deployment.
- GitHub-based source control.

If the Lovable environment requires React and Vite, retain its supported stack but ensure every public content page can be statically generated or pre-rendered with complete HTML and metadata.

Important restrictions:

- Do NOT enable Lovable Cloud.
- Do NOT introduce Supabase or a mandatory database.
- Do NOT require proprietary Lovable backend services.
- Do NOT require paid APIs for core functionality.
- Do NOT expose API keys in frontend code.
- Ensure the project can be exported to GitHub and independently hosted.
- Include a README with local development, build, content publishing and deployment instructions.
- Ensure deep links work correctly when deployed.

## 3. Design philosophy

Create a premium, trustworthy healthcare editorial experience inspired by:

- Healthline.com
- WebMD.com
- MedicalNewsToday.com
- VerywellHealth.com
- MayoClinic.org
- ClevelandClinic.org

Use these websites as inspiration for information architecture, readability and discovery. Do not copy their branding, copyrighted content or exact layouts.

The design should feel:

- Modern.
- Editorial.
- Scientifically credible.
- Human and approachable.
- Calm and professional.
- Content-rich without being cluttered.
- Suitable for international audiences.

Avoid:

- Generic SaaS landing-page designs.
- Excessive gradients.
- Oversized empty hero sections.
- Too many rounded cards.
- Excessive animations.
- Unnecessary glassmorphism.
- Stock photographs of doctors on every section.
- Fake statistics, testimonials or medical credentials.

## 4. Brand identity

Brand name: HealthAnswerHub

Primary tagline: Your Health Questions. Evidence-Based Answers.

Secondary tagline: Discover. Understand. Stay Informed.

Suggested colour palette:

- Primary teal: #087E78
- Dark navy: #12343B
- Light mint: #EAF6F4
- Background: #FFFFFF
- Secondary background: #F7F9FA
- Primary text: #1F2937
- Muted text: #64748B
- Borders: #E2E8F0

Use a clean, accessible typography system with Inter or an equivalent modern font.

Create an original logo combining a conversational speech bubble with a subtle healthcare or pulse symbol.

Provide:

- Full horizontal logo.
- Compact mobile logo.
- Favicon.
- Social sharing image template.

## 5. Global navigation

Create a responsive header with the following navigation:

- Health Conditions
- Symptoms
- Tests & Reports
- Healthy Living
- Treatments
- Health Questions
- Health News

Include:

- Prominent search icon.
- Country or region selector.
- Language selector architecture.
- Mobile navigation drawer.
- Secondary links for Write for Us and Advertise.

Create an expandable mega menu for major health categories.

The country selector should support future localized content without forcing users to leave the global version.

## 6. Homepage design

Build a content-rich homepage that encourages discovery.

### Section A: Hero and health search

Headline:

**What health question is on your mind?**

Supporting text:

Explore reliable, easy-to-understand information about health conditions, symptoms, medical tests and healthy living.

Create a large functional search bar with placeholder text:

Search symptoms, diseases, tests or health questions...

Include suggested search queries:

- What is insulin resistance?
- What does HbA1c mean?
- What is grade 1 fatty liver?
- What causes high blood pressure?
- What are the symptoms of vitamin D deficiency?
- What is the difference between PCOS and PCOD?

These are editorially selected example questions, not live trending search data.

Search must work against the local published content index.

Do not simulate AI-generated medical answers.

### Section B: Explore health topics

Create visually appealing category cards with meaningful icons or editorial images.

Categories:

- Diabetes
- Heart Health
- Liver Health
- Kidney Health
- Cancer
- Women's Health
- Men's Health
- Mental Health
- Children's Health
- Senior Health
- Thyroid Health
- Obesity and Metabolic Health
- Respiratory Health
- Digestive Health
- Bone and Joint Health
- Nutrition and Deficiencies

Each card must link to a dedicated category landing page.

### Section C: Health questions people ask

Create an answer-first editorial section containing conversational questions.

Examples:

- Can fatty liver occur in people who do not drink alcohol?
- What is the difference between fasting blood sugar and HbA1c?
- Can young adults develop high blood pressure?
- What does an elevated TSH result mean?
- What is the difference between cholesterol and triglycerides?
- What is the difference between a screening test and a diagnostic test?

Each question must link to a dedicated educational article when published.

Do not generate unverified medical answers.

### Section D: Featured health guides

Create a magazine-style editorial grid with one large featured article and smaller supporting articles.

Include:

- Featured image.
- Category.
- Article title.
- Short description.
- Author information where available.
- Publication date.
- Reading time.
- Medical review status.

Only display medical review badges when a real reviewer has reviewed the article.

### Section E: Understand your medical tests

Create a dedicated homepage section for:

- HbA1c
- Complete Blood Count
- Lipid Profile
- Liver Function Test
- Kidney Function Test
- Thyroid Profile
- Vitamin D Test
- Vitamin B12 Test
- ECG
- MRI
- CT Scan
- FibroScan

The purpose is to explain what tests measure, why they are used and what patients can expect.

Do not create a personalized diagnostic interpretation tool.

### Section F: Health by age group

Create dedicated discovery sections for:

- Children and teenagers
- Ages 18–25
- Ages 26–40
- Ages 41–60
- Ages 60+

Provide age-relevant article recommendations without implying that every condition is exclusive to a particular age group.

### Section G: Healthy living

Include editorial categories for:

- Nutrition
- Exercise
- Sleep
- Weight management
- Stress management
- Preventive health
- Healthy ageing
- Metabolic health

### Section H: Seasonal health

Create a configurable seasonal content section.

Examples:

- Winter respiratory health.
- Summer heat-related illness.
- Monsoon-related diseases in South Asia.
- Seasonal allergies.
- Air pollution and respiratory health.
- Festival-related nutrition.
- Exam-season stress.

Seasonal content must support regional differences between countries and hemispheres.

### Section I: Health around the world

Create a global healthcare information discovery section for:

- United States
- United Kingdom
- India
- Canada
- Australia
- UAE
- Singapore

Support country-specific articles about healthcare systems, diagnostic costs, insurance, screening programmes and healthcare access.

### Section J: Latest articles

Display the latest published articles with:

- Featured images.
- Category labels.
- Publication dates.
- Reading time.
- Author information.

Provide category filters and crawlable pagination.

### Section K: Expert contributions

Create a professional section inviting contributions from:

- Doctors.
- Medical researchers.
- Registered dietitians.
- Healthcare professionals.
- Diagnostic laboratories.
- Hospitals.
- Healthcare technology companies.
- Health insurance specialists.

CTA: Become a Contributor

### Section L: Newsletter

Headline:

**Health information worth understanding.**

Create a newsletter subscription interface.

Do not pretend that subscriptions are stored or delivered if no mailing service is connected.

Keep newsletter integration optional and configurable.

## 7. Website architecture

Create the following routes and reusable page templates:

- /
- /conditions/
- /conditions/[condition]/
- /symptoms/
- /symptoms/[symptom]/
- /tests/
- /tests/[test]/
- /treatments/
- /treatments/[treatment]/
- /lifestyle/
- /nutrition/
- /mental-health/
- /womens-health/
- /mens-health/
- /childrens-health/
- /senior-health/
- /questions/
- /questions/[question]/
- /healthcare-costs/
- /countries/
- /countries/[country]/
- /news/
- /blog/
- /blog/[slug]/
- /authors/
- /authors/[slug]/
- /medical-reviewers/
- /medical-reviewers/[slug]/
- /search/
- /about/
- /contact/
- /write-for-us/
- /advertise/
- /editorial-policy/
- /medical-review-policy/
- /fact-checking-policy/
- /corrections-policy/
- /advertising-policy/
- /medical-disclaimer/
- /privacy-policy/
- /terms/

Use clean, descriptive URLs and consistent trailing-slash behaviour.

Avoid creating multiple indexable URLs for the same article.

## 8. Initial SEO content clusters

Create the content architecture for five initial disease clusters.

### Cluster 1: Fatty liver

Pillar page:

Fatty Liver Disease: Causes, Symptoms, Grades, Tests and Treatment Options

Supporting articles:

- Grade 1, Grade 2 and Grade 3 Fatty Liver Explained
- FibroScan Test: Procedure, Results and Costs
- Fatty Liver and Nutrition: What Research Says
- Can Non-Drinkers Develop Fatty Liver?
- Fatty Liver and Diabetes: Understanding the Connection

### Cluster 2: Diabetes

Pillar page:

Type 2 Diabetes: Symptoms, Blood Sugar, Diagnosis and Healthcare Options

Supporting articles:

- Normal Blood Sugar Levels Explained
- Prediabetes vs Diabetes
- HbA1c Test: Meaning, Procedure and Costs
- Diabetes and Carbohydrates: Understanding Food Choices
- Diabetes and Health Insurance

### Cluster 3: Obesity and metabolic health

Pillar page:

Obesity and Insulin Resistance: Understanding Metabolic Health

Supporting articles:

- Insulin Resistance: Meaning, Symptoms and Tests
- BMI vs Waist Circumference
- Belly Fat and Metabolic Health Risks
- GLP-1 Treatments: Medical Considerations
- Medical Weight Management vs Bariatric Surgery

### Cluster 4: PCOS and PCOD

Pillar page:

PCOS and PCOD: Symptoms, Diagnosis, Fertility and Treatment Options

Supporting articles:

- PCOS vs PCOD: Understanding the Terminology
- PCOS Diagnostic Tests
- PCOS and Irregular Periods
- PCOS and Insulin Resistance
- Pregnancy and PCOS: Understanding Fertility Consultations

### Cluster 5: Hypertension

Pillar page:

High Blood Pressure: Understanding BP Readings, Diagnosis and Treatment

Supporting articles:

- Understanding Normal Blood Pressure Readings
- Digital vs Manual Blood Pressure Monitors
- Why Blood Pressure Readings Change
- Hypertension and Kidney Disease
- High Blood Pressure and Health Insurance

Create these 30 entries as structured editorial drafts.

Do not automatically publish AI-generated medical claims.

Drafts must not appear in public search results, XML sitemaps, article listings or indexable pages until approved.

Prepare additional category architecture for:

- Cancer.
- Cardiovascular disease.
- Chronic kidney disease.
- Thyroid disorders.
- Anaemia.
- Vitamin deficiencies.
- Arthritis.
- Asthma.
- COPD.
- Tuberculosis.
- Stroke.
- Neurological conditions.

## 9. Article page design

Article pages are the most important part of the website.

Create a premium, readable editorial layout.

Each article should support:

1. Breadcrumb navigation.
2. Clear H1 title.
3. Short introductory summary.
4. Author name and biography.
5. Medical reviewer information, if applicable.
6. Published and updated dates.
7. Reading time.
8. Featured image.
9. Key takeaways.
10. Table of contents.
11. Well-structured H2 and H3 headings.
12. Comparison tables.
13. Educational illustrations.
14. Frequently asked questions.
15. Inline source citations.
16. Authoritative references.
17. Related health conditions.
18. Related articles.
19. Medical disclaimer.
20. Sponsored content disclosure where applicable.
21. Corrections or feedback link.

Use a comfortable reading width of approximately 700–800 pixels.

Desktop layout may include a sticky table of contents and relevant article recommendations.

Mobile layout must prioritize reading comfort and accessibility.

For symptom-related articles, support prominent, medically reviewed emergency warning information where appropriate.

Never imply that reading an article provides a diagnosis.

## 10. SEO requirements

Implement technical SEO from day one.

Every indexable page must have:

- Unique title tag.
- Unique meta description.
- Canonical URL.
- Open Graph metadata.
- Social sharing metadata.
- Semantic HTML.
- One descriptive H1.
- Logical heading hierarchy.
- Descriptive image alt text.
- Crawlable internal links.
- Breadcrumb navigation.

Generate:

- robots.txt
- sitemap.xml
- RSS feed
- Web app manifest
- Favicon assets
- Custom 404 page

Include only approved, published, canonical pages in XML sitemaps.

Search results, drafts, empty category pages and internal preview pages should not be indexed.

Implement appropriate JSON-LD structured data:

- Organization
- WebSite
- BreadcrumbList
- Article
- BlogPosting
- MedicalWebPage where semantically appropriate
- Person for real authors and reviewers

Only use structured data that matches visible page content.

Do not fabricate ratings, medical qualifications, reviews or publication statistics.

Do not promise FAQ rich results or AI citations.

## 11. GEO — Generative Engine Optimization

Design the content architecture to make information understandable and verifiable by AI-powered search systems, including:

- ChatGPT Search
- Google AI Overviews
- Google AI Mode
- Gemini
- Perplexity
- Microsoft Copilot

Implement:

- Question-first article titles where appropriate.
- Concise introductory answers.
- Clear definitions.
- Self-contained explanatory paragraphs.
- Comparison tables.
- Natural-language FAQs.
- Inline authoritative citations.
- Consistent medical terminology.
- Clearly identified authors and reviewers.
- Source publication dates.
- Last-reviewed dates.
- Country-specific context.
- Logical entity relationships through internal links.
- Accessible, server-rendered or pre-rendered HTML.

Create an optional llms.txt file containing links to key published resources.

Treat llms.txt as experimental, not a guaranteed AI ranking mechanism.

Make AI crawler permissions configurable in robots.txt.

Do not create hidden text, artificial keyword repetition or pages generated solely to manipulate AI search systems.

## 12. E-E-A-T and healthcare credibility

Health information falls under Google's Your Money or Your Life category.

Build a strong editorial trust framework.

Create dedicated pages for:

- About HealthAnswerHub.
- Editorial standards.
- Medical review process.
- Fact-checking process.
- Corrections policy.
- Advertising and sponsorship policy.
- Medical disclaimer.
- Author profiles.
- Medical reviewer profiles.

Provide support for authoritative sources such as:

- World Health Organization.
- Centers for Disease Control and Prevention.
- National Institutes of Health.
- National Health Service.
- National Cancer Institute.
- National Institute of Diabetes and Digestive and Kidney Diseases.
- Indian Council of Medical Research.
- Ministry of Health and Family Welfare, India.
- Peer-reviewed medical journals.
- Relevant national medical authorities.

Do not invent medical reviewers, doctor profiles, professional affiliations, clinical evidence or citations.

Clearly distinguish:

- Editorially reviewed.
- Medically reviewed.
- Sponsored.
- Guest contribution.
- Draft.

Only display trust claims that can be verified.

## 13. Guest-post and contributor portal

Guest contributions are a major business requirement.

Create a dedicated, SEO-friendly Write for Us page.

Page title:

**Health Write for Us — Contribute to HealthAnswerHub**

Suggested URL:

/write-for-us/

Include:

- Introduction to HealthAnswerHub.
- Who can contribute.
- Accepted health topics.
- Editorial guidelines.
- Medical evidence requirements.
- Originality requirements.
- Author biography requirements.
- Reference and citation requirements.
- Sponsored content disclosure.
- Submission process.
- Frequently asked questions.
- Pitch an Article CTA.

Accepted categories:

- Health and wellness.
- Lifestyle diseases.
- Chronic diseases.
- Diabetes.
- Heart health.
- Cancer awareness.
- Women's health.
- Mental health.
- Nutrition.
- Diagnostic tests.
- Healthcare technology.
- Medical research.
- Healthcare insurance.
- Senior care.
- Preventive healthcare.

Reject:

- Plagiarized articles.
- Unsupported medical claims.
- Miracle cures.
- Misleading supplement promotions.
- Unlicensed medical advice.
- Fake testimonials.
- Link schemes.
- Articles created solely to manipulate search rankings.

Create a contributor submission interface with:

- Full name.
- Email address.
- Organization.
- Professional designation.
- Website.
- Proposed article title.
- Target category.
- Article summary.
- Relevant qualifications.
- Contribution type: editorial or sponsored.
- Disclosure of commercial relationships.

Without a backend, allow the form to prepare an email submission to a configurable contact address.

Do not display a successful submission message unless delivery is actually confirmed.

Do not invent a working contact email. Use a clearly documented configuration value.

## 14. Advertising and sponsored content

Create a dedicated Advertise page.

Headline:

**Connect Your Healthcare Brand With an Informed Global Audience**

Target advertisers:

- Hospitals.
- Diagnostic laboratories.
- Specialist clinics.
- Health technology companies.
- Medical device manufacturers.
- Health insurance providers.
- Fitness platforms.
- Nutrition platforms.
- Home healthcare providers.

Support:

- Sponsored educational articles.
- Newsletter sponsorships.
- Healthcare brand awareness campaigns.
- Clearly labelled display advertisements.
- Expert educational collaborations.

Create an advertiser inquiry form with configurable email delivery.

Do not invent traffic figures, audience demographics, domain authority, monthly impressions or advertiser testimonials.

All sponsored outbound links must use rel="sponsored" where appropriate.

Do not sell dofollow backlinks or guaranteed rankings.

Sponsored content must not override independent editorial standards.

## 15. Global and multilingual architecture

English is the primary launch language.

Prepare the architecture for:

- Hindi.
- Spanish.
- French.
- Arabic.
- German.

Do not automatically generate or publish unreviewed translations.

Support future locale routes such as:

- /hi/
- /es/
- /fr/
- /ar/
- /de/

Use correct hreflang and language metadata when translated pages actually exist.

Support localized:

- Medical terminology.
- Currency.
- Healthcare costs.
- Healthcare systems.
- Insurance information.
- Seasonal health topics.
- Emergency information.
- National healthcare guidelines.

Do not assume that medical costs, screening recommendations or healthcare regulations are identical across countries.

## 16. Content management architecture

Use a GitHub-based content management model initially.

Create a structured content directory containing:

- Conditions.
- Symptoms.
- Tests.
- Treatments.
- Questions.
- Lifestyle.
- Nutrition.
- Countries.
- Blog articles.
- Author profiles.
- Reviewer profiles.

Each article should support metadata fields:

- title
- slug
- description
- category
- subcategory
- tags
- featuredImage
- featuredImageAlt
- author
- medicalReviewer
- publishedDate
- updatedDate
- reviewedDate
- readingTime
- language
- country
- references
- relatedArticles
- seoTitle
- seoDescription
- canonicalUrl
- sponsored
- sponsorName
- disclosure
- status

Supported statuses:

- draft
- pending-review
- published
- archived

Implement validation to prevent publishing incomplete or incorrectly labelled articles.

Provide a documented workflow for adding new articles through GitHub.

## 17. Health search functionality

Implement functional local search.

Search across published:

- Diseases.
- Symptoms.
- Tests.
- Treatments.
- Health questions.
- Blog articles.

Support:

- Search suggestions.
- Keyword matching.
- Category filtering.
- Relevant result descriptions.
- Empty-state suggestions.
- Mobile-friendly search.

Create a synonym configuration for terms such as:

- High blood pressure and hypertension.
- Blood sugar and blood glucose.
- Fatty liver, NAFLD and MASLD.
- PCOS and commonly searched PCOD terminology.

Do not claim that search results provide medical diagnosis.

## 18. Performance and accessibility

Optimize for Core Web Vitals.

Target:

- LCP of 2.5 seconds or less.
- INP of 200 milliseconds or less.
- CLS of 0.1 or less.
- Lighthouse performance and SEO scores above 90 where achievable.

Implement:

- Optimized WebP or AVIF images.
- Responsive image sizes.
- Lazy loading for below-the-fold images.
- Minimal JavaScript.
- Efficient font loading.
- Accessible colour contrast.
- Keyboard navigation.
- Semantic landmarks.
- Accessible forms.
- Reduced-motion support.
- Responsive layouts.

Ensure compatibility with mobile phones, tablets and desktop screens.

These are performance targets, not claims of achieved scores.

## 19. Analytics and measurement

Prepare optional configuration for:

- Google Analytics 4.
- Google Search Console.
- Bing Webmaster Tools.
- Privacy-friendly analytics.

Track configurable events for:

- Internal search.
- Article engagement.
- Contributor inquiries.
- Advertiser inquiries.
- Newsletter interactions.
- Category navigation.

Do not send health-related search terms, personal health information or sensitive form data to analytics providers.

Do not enable third-party tracking before appropriate consent where required.

Do not create a publicly accessible internal SEO progress dashboard.

## 20. Footer

Create a comprehensive editorial footer.

Include:

- About HealthAnswerHub.
- Health Conditions.
- Symptoms.
- Tests & Reports.
- Healthy Living.
- Health Questions.
- Write for Us.
- Advertise.
- Editorial Policy.
- Medical Review Policy.
- Corrections Policy.
- Privacy Policy.
- Terms.
- Medical Disclaimer.
- Contact.

Display:

HealthAnswerHub provides educational health information and does not replace professional medical advice, diagnosis or treatment.

Copyright year should update automatically.

## 21. Future expansion

Keep the frontend architecture extensible for:

- Health glossary.
- Country-specific healthcare cost guides.
- Educational health calculators.
- Expert interviews.
- Healthcare research summaries.
- Contributor management.
- Editorial review workflows.
- Multilingual publishing.
- Evidence-based AI search assistant.

Do not implement a medical chatbot, symptom diagnosis engine or personalized treatment recommendations in the initial release.

## 22. Final implementation instructions

Build the actual frontend, not just a mockup or a project proposal.

Start with:

1. Brand identity and global design system.
2. Responsive header and navigation.
3. Complete homepage.
4. Category landing page templates.
5. Article page templates.
6. Functional content search.
7. GitHub-based content architecture.
8. Initial 30 editorial draft entries.
9. Write for Us page.
10. Advertise page.
11. Editorial and legal policy pages.
12. Technical SEO and GEO foundation.
13. Cloudflare Pages-compatible deployment configuration.

Use original editorial illustrations or appropriately licensed imagery.

Ensure every published article supports a featured image.

Do not leave broken navigation links, missing images, non-functional buttons or misleading placeholder content.

Use clearly labelled, non-indexable preview content where real articles are not yet available.

Before finishing:

- Test mobile and desktop responsiveness.
- Validate internal navigation.
- Verify search functionality.
- Check generated metadata.
- Validate structured data.
- Check sitemap and robots.txt.
- Verify draft content exclusion.
- Verify sponsored content disclosure.
- Run the production build.
- Document all remaining configuration requirements.

Deliver a polished, professional, scalable healthcare publication that is ready for GitHub integration and independent deployment.

The final experience should feel like a credible international health publication, not a generic AI-generated website.
