// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { pageTitles, topics, countries, slugify } from "./src/lib/site";
import drafts from "./content/editorial-drafts.json";

export default defineConfig({
  tanstackStart: {
    pages: [
      { path: "/" },
      ...Object.keys(pageTitles).map((slug) => ({ path: `/${slug}/` })),
      { path: "/search/" },
      ...drafts
        .filter((article) => article.status === "published")
        .map((article) => ({ path: `/blog/${article.slug}/` })),
      ...topics.map(([, slug]) => ({ path: `/conditions/${slug}/` })),
      ...countries.map((country) => ({ path: `/countries/${slugify(country)}/` })),
      ...[
        "HbA1c",
        "Complete Blood Count",
        "Lipid Profile",
        "Liver Function Test",
        "Kidney Function Test",
        "Thyroid Profile",
        "Vitamin D Test",
        "Vitamin B12 Test",
        "ECG",
        "MRI",
        "CT Scan",
        "FibroScan",
      ].map((test) => ({ path: `/tests/${slugify(test)}/` })),
    ],
    prerender: { enabled: true, autoStaticPathsDiscovery: false },
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
