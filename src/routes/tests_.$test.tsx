import { createFileRoute, notFound } from "@tanstack/react-router";
import { GeneralPage, ArticlePage } from "@/components/health/pages";
import { pageHead } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
import { reports } from "@/lib/collections";
export const Route = createFileRoute("/tests_/$test")({
  head: ({ params }) => {
    const report = reports.find((r) => r.slug === params.test);
    const head = pageHead(
      "/tests/" + params.test,
      reports.find((r) => r.slug === params.test)?.title ?? params.test.split("-").join(" "),
      reports.find((r) => r.slug === params.test)?.summary ??
        "This medical report explanation is unavailable.",
      !report,
    );
    return {
      ...head,
      scripts: [
        ...head.scripts,
        ...(report
          ? [
              {
                type: "application/ld+json",
                children: JSON.stringify({
                  "@context": "https://schema.org",
                  "@type": "MedicalWebPage",
                  name: report.title,
                  description: report.summary,
                  about: { "@type": "MedicalTest", name: report.title },
                  citation: report.source,
                }),
              },
            ]
          : []),
      ],
    };
  },
  component: Page,
});
function Page() {
  const params = Route.useParams();
  return <GeneralPage section="tests" detail={params.test} />;
}
