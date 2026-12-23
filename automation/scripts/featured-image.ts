/**
 * Agent 10 helper — Featured image resolution (deterministic, zero-cost).
 *
 * Resolution order (no paid image generation, no copied competitor images):
 *   1. A sourced, license-recorded image the Image Agent already placed on disk,
 *      unless another article already uses it. Covers are never repeated.
 *   2. A locally generated, brand-coloured SVG illustration (original work) whose
 *      colours and motif vary by article.
 *
 * Returns the public path to use as featuredImage and a licensing record.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PATHS } from "./policy";

export type ImageLicense = {
  sourceUrl: string;
  license: string;
  attribution: string;
};

export type ResolvedImage = {
  featuredImage: string;
  license: ImageLicense;
};

const PALETTES = [
  ["#e6f4f1", "#1f7a6f", "#e2b340"],
  ["#fbf4e4", "#c8553d", "#1f7a6f"],
  ["#fbeeea", "#b5563f", "#6f9a3a"],
  ["#eef5e6", "#6f9a3a", "#c8553d"],
  ["#eaf1f8", "#2f6690", "#e2b340"],
] as const;

/** Motifs are drawn around 0,0 and stay within about 130px of it. */
const MOTIFS: ((a: string, b: string) => string)[] = [
  (a, b) =>
    `<circle cx="-45" r="85" fill="${a}"/><circle cx="45" r="85" fill="${b}" opacity=".85"/>`,
  (a, b) =>
    `<path d="M0 95C-125 15-140-50-100-85C-65-110-18-95 0-55C18-95 65-110 100-85C140-50 125 15 0 95Z" fill="${a}"/><circle r="22" fill="${b}"/>`,
  (a, b) =>
    `<path d="M-120 90h240" stroke="${a}" stroke-width="10" stroke-linecap="round"/><rect x="-100" y="0" width="45" height="80" rx="8" fill="${a}"/><rect x="-22" y="-50" width="45" height="130" rx="8" fill="${b}"/><rect x="55" y="-95" width="45" height="175" rx="8" fill="${a}"/>`,
  (a, b) =>
    `<path d="M-30-95h60v65h65v60h-65v65h-60v-65h-65v-60h65z" fill="${a}"/><circle r="20" fill="${b}"/>`,
  (a, b) =>
    `<path d="M0 95C-100 70-100-50 0-100C100-50 100 70 0 95Z" fill="${a}"/><path d="M0 105V-50M0 20l38-32M0 50l-38-32" stroke="${b}" stroke-width="9" fill="none" stroke-linecap="round"/>`,
  (a, b) =>
    `<circle r="95" fill="none" stroke="${a}" stroke-width="14"/><path d="M-125 0h65l25-50 40 100 30-50h90" stroke="${b}" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  (a, b) =>
    `<path d="M0-105C50-40 80 0 80 35A80 80 0 0 1-80 35C-80 0-50-40 0-105Z" fill="${a}"/><circle cy="38" r="28" fill="${b}"/>`,
];

function hash(value: string): number {
  let h = 2166136261;
  for (const ch of value) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

/** Wraps to at most three lines so long titles are not cut mid-word. */
function wrapTitle(title: string, max = 34): string[] {
  const lines: string[] = [];
  for (const word of title.split(/\s+/).filter(Boolean)) {
    const last = lines.at(-1);
    if (last !== undefined && last.length + word.length < max)
      lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines.length > 3 ? [...lines.slice(0, 2), `${lines[2]}…`] : lines;
}

/** Colours and motif come from the slug and position, so consecutive posts differ. */
export function brandedSvg(title: string, category: string, slug: string, position = 0): string {
  const safe = title.replace(/[<>&"]/g, "");
  const cat = category.replaceAll("-", " ");
  const [bg, a, b] = PALETTES[position % PALETTES.length]!;
  const motif = MOTIFS[position % MOTIFS.length]!(a, b);
  const angle = (hash(slug) % 21) - 10;
  const text = wrapTitle(safe)
    .map(
      (line, i) =>
        `<text x="600" y="${430 + i * 50}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="40" font-weight="700" fill="#16343a">${line}</text>`,
    )
    .join("\n  ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" role="img" aria-label="${safe}">
  <rect width="1200" height="675" fill="${bg}"/>
  <circle cx="600" cy="215" r="165" fill="#ffffff" opacity=".75"/>
  <g transform="translate(600 215) rotate(${angle})">${motif}</g>
  ${text}
  <text x="600" y="600" text-anchor="middle" font-family="system-ui, sans-serif" font-size="24" fill="#466f6a">${cat} · HealthAnswerHub</text>
</svg>
`;
}

type CoverRecord = { slug: string; featuredImage?: string };

function loadRecords(): CoverRecord[] {
  return existsSync(PATHS.drafts)
    ? (JSON.parse(readFileSync(PATHS.drafts, "utf8")) as CoverRecord[])
    : [];
}

/**
 * @param pkg       article package (may already carry featuredImage + image license)
 * @param write     when false (dry run) do not touch disk
 */
export function resolveFeaturedImage(
  pkg: {
    slug: string;
    title: string;
    category: string;
    featuredImage?: string;
    image?: Partial<ImageLicense>;
  },
  write = true,
): ResolvedImage {
  const records = loadRecords();
  const usedElsewhere = records.some(
    (r) => r.slug !== pkg.slug && r.featuredImage === pkg.featuredImage,
  );

  // 1. Image Agent sourced a file, it exists on disk and no other article uses it.
  if (
    pkg.featuredImage &&
    !usedElsewhere &&
    existsSync(join(PATHS.imagesDir, "..", pkg.featuredImage.replace(/^\/images\//, "images/")))
  ) {
    return {
      featuredImage: pkg.featuredImage,
      license: {
        sourceUrl: pkg.image?.sourceUrl ?? "",
        license: pkg.image?.license ?? "approved-site-asset",
        attribution: pkg.image?.attribution ?? "",
      },
    };
  }

  // 2. Generate a brand SVG illustration (original local work).
  const rel = `/images/${pkg.slug}.svg`;
  if (write) {
    mkdirSync(PATHS.imagesDir, { recursive: true });
    const disk = join(PATHS.imagesDir, `${pkg.slug}.svg`);
    if (!existsSync(disk))
      writeFileSync(disk, brandedSvg(pkg.title, pkg.category, pkg.slug, records.length));
  }
  return {
    featuredImage: rel,
    license: {
      sourceUrl: "",
      license: "generated-local",
      attribution: "Original illustration generated by HealthAnswerHub",
    },
  };
}
