import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Calendar, Clock } from "lucide-react";
import { PublicMarketingLayout } from "@/components/PublicMarketingLayout";
import { Button } from "@/components/ui/button";
import { getGuideBySlug } from "@/lib/guides";
import { breadcrumbJsonLd, pageHead, site } from "@/lib/site";

export const Route = createFileRoute("/guides_/$slug")({
  loader: ({ params }) => {
    const guide = getGuideBySlug(params.slug);
    if (!guide) throw notFound();
    return guide;
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return pageHead("Guide not found", "The requested Tanyora guide could not be found.", undefined, true);
    }
    const path = `/guides/${loaderData.slug}`;
    return pageHead(loaderData.title, loaderData.description, path, false, {
      ogType: "article",
      jsonLd: [
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Guides", path: "/guides" },
          { name: loaderData.title, path },
        ]),
        {
          "@context": "https://schema.org",
          "@type": "Article",
          headline: loaderData.title,
          description: loaderData.description,
          image: site.ogImage,
          datePublished: loaderData.publishedAt,
          dateModified: loaderData.updatedAt,
          author: { "@type": "Organization", name: loaderData.author },
          publisher: {
            "@type": "Organization",
            name: site.name,
            logo: { "@type": "ImageObject", url: `${site.publicUrl}/icon-512.png` },
          },
          mainEntityOfPage: `${site.publicUrl}${path}`,
        },
      ],
    });
  },
  component: GuideDetailPage,
});

function GuideDetailPage() {
  const guide = Route.useLoaderData();
  return (
    <PublicMarketingLayout
      crumbs={[
        { label: "Guides", to: "/guides" },
        { label: guide.title },
      ]}
    >
      <article className="website-container py-10 md:py-14">
        <div className="mx-auto max-w-3xl">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-primary">
            <span>{guide.category}</span>
            <span className="inline-flex items-center gap-1 font-normal text-muted-foreground">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {guide.readTime}
            </span>
            <span className="inline-flex items-center gap-1 font-normal text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              Updated {guide.updatedAt}
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-foreground md:text-4xl">
            {guide.title}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground md:text-lg">
            {guide.intro}
          </p>

          <div className="mt-10 space-y-8">
            {guide.sections.map((section) => (
              <section key={section.heading} className="space-y-3">
                <h2 className="text-2xl font-bold text-foreground">{section.heading}</h2>
                {section.paragraphs.map((p) => (
                  <p key={p} className="text-base leading-relaxed text-muted-foreground">{p}</p>
                ))}
                {section.bullets && (
                  <ul className="list-disc space-y-2 pl-5 text-base text-muted-foreground">
                    {section.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <div className="mt-12 rounded-2xl border bg-card p-6">
            <h2 className="text-lg font-bold text-foreground">Related resources</h2>
            <div className="mt-3 flex flex-wrap gap-3">
              {guide.relatedLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium text-foreground hover:border-primary hover:text-primary transition-colors"
                >
                  {link.label}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <Link to="/guides" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              All guides
            </Link>
            <Button asChild className="website-cta">
              <Link to="/auth" search={{ mode: "signup" }}>
                Get Started Free
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </article>
    </PublicMarketingLayout>
  );
}