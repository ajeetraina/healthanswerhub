import { createFileRoute } from "@tanstack/react-router";
import { Home } from "@/components/health/discovery";
import { pageHead, site } from "@/lib/site";
export const Route = createFileRoute("/")({
  head: () => {
    const head = pageHead(
      "/",
      "Your Health Questions. Evidence-Based Answers.",
      "Explore health conditions, symptoms, medical tests and healthy living with HealthAnswerHub, an independent global health publication.",
    );
    return {
      ...head,
      scripts: [
        ...head.scripts,
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            "@id": `${site.origin}/#organization`,
            name: site.name,
            url: site.origin,
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            "@id": `${site.origin}/#website`,
            name: site.name,
            url: site.origin,
            inLanguage: "en",
            potentialAction: {
              "@type": "SearchAction",
              target: {
                "@type": "EntryPoint",
                urlTemplate: `${site.origin}/search?q={search_term_string}`,
              },
              "query-input": "required name=search_term_string",
            },
          }),
        },
      ],
    };
  },
  component: Home,
});
