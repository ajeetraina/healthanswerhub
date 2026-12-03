import type { Article } from "./publication";
export type Contributor = {
  slug: string;
  name: string;
  kind: "Organization" | "Person";
  bio: string;
  qualifications: string[];
  verified: boolean;
  medicalReviewer: boolean;
};
// Only add personal profiles after identity and qualifications have been verified.
export const contributors: Contributor[] = [
  {
    slug: "healthanswerhub-editorial-team",
    name: "HealthAnswerHub Editorial Team",
    kind: "Organization",
    bio: "The publication’s editorial byline for educational health articles. Editorial attribution is not a claim of medical review.",
    qualifications: [],
    verified: false,
    medicalReviewer: false,
  },
];
export function verifiedReview(article: Article) {
  const reviewer = contributors.find(
    (c) =>
      c.name === article.medicalReviewer && c.kind === "Person" && c.verified && c.medicalReviewer,
  );
  return article.reviewedDate && reviewer ? reviewer : undefined;
}
