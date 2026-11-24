import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Clock } from "lucide-react";
import { PublicMarketingLayout } from "@/components/PublicMarketingLayout";
import { Button } from "@/components/ui/button";
import { GUIDES } from "@/lib/guides";
import { breadcrumbJsonLd, pageHead } from "@/lib/site";

export const Route = createFileRoute("/guides/")({
  head: () =>
    pageHead(
      "Cloud Storage & File Sharing Guides",
      "Practical tutorials on sharing large files online, using expiring links, connecting Telegram bots, and understanding the Tanyora Creator Program.",
      "/guides",
      false,
      {
        jsonLd: [
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Guides", path: "/guides" },
          ]),
        ],
      },
    ),
  component: GuidesPage,
});

function GuidesPage() {
  return (
    <PublicMarketingLayout crumbs={[{ label: "Guides" }]}>
      <section className="website-container py-12 md:py-16">
        <div className="max-w-3xl">
          <span className="website-tag"><span />Resource Center</span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-foreground md:text-5xl">
            Cloud Storage &amp; File Sharing Guides
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground md:text-lg">
            Practical, straight-to-the-point tutorials for uploading files, setting link expiry timers, managing Telegram bot workflows, and using the Tanyora platform effectively.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {GUIDES.map((guide) => (
            <article
              key={guide.slug}
              className="flex flex-col justify-between rounded-2xl border bg-card p-6 shadow-sm transition-colors hover:border-primary/40"
            >
              <div>
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-primary">
                  <span>{guide.category}</span>
                  <span className="inline-flex items-center gap-1 font-normal text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {guide.readTime}
                  </span>
                </div>
                <h2 className="mt-3 text-xl font-bold leading-snug text-foreground">
                  <Link to="/guides/$slug" params={{ slug: guide.slug }} className="hover:text-primary transition-colors">
                    {guide.title}
                  </Link>
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  {guide.description}
                </p>
              </div>
              <div className="mt-6">
                <Link
                  to="/guides/$slug"
                  params={{ slug: guide.slug }}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  Read guide
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-14 rounded-2xl border bg-muted/40 p-8 text-center">
          <h2 className="text-2xl font-bold text-foreground">Ready to upload and share your files?</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
            Start free on the web dashboard and access your shared library on Android.
          </p>
          <div className="mt-6">
            <Button asChild size="lg" className="website-cta">
              <Link to="/auth" search={{ mode: "signup" }}>
                Create Free Account
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </PublicMarketingLayout>
  );
}