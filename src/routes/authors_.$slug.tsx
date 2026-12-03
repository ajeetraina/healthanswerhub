import { createFileRoute, notFound } from "@tanstack/react-router";
import { Profiles } from "@/components/health/profiles";
import { contributors } from "@/lib/contributors";
import { pageHead } from "@/lib/site";
import { publishedArticles } from "@/lib/content";
export const Route = createFileRoute("/authors_/$slug")({
  loader: ({ params }) => {
    const profile = contributors.find((c) => c.slug === params.slug);
    if (!profile) throw notFound();
    return profile;
  },
  head: ({ params, loaderData }) => ({
    ...pageHead(
      "/authors/" + params.slug,
      loaderData?.name ?? "Profile unavailable",
      loaderData?.bio ?? "This contributor profile is unavailable.",
      !loaderData,
    ),
    scripts: loaderData
      ? [
          {
            type: "application/ld+json",
            children: JSON.stringify({
              "@context": "https://schema.org",
              "@type": loaderData.kind,
              name: loaderData.name,
              description: loaderData.bio,
              url: "https://healthanswerhub.com/authors/" + loaderData.slug + "/",
            }),
          },
        ]
      : [],
  }),
  component: Page,
});
function Page() {
  const profile = Route.useLoaderData();
  return <Profiles profile={profile} />;
}
