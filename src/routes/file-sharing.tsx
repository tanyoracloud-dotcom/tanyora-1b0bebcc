import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Clock, Link2, Play, ShieldCheck, Share2 } from "lucide-react";
import { PublicMarketingLayout } from "@/components/PublicMarketingLayout";
import { Button } from "@/components/ui/button";
import { breadcrumbJsonLd, pageHead } from "@/lib/site";

export const Route = createFileRoute("/file-sharing")({
  head: () =>
    pageHead(
      "Online File Sharing With Expiring Links",
      "Share videos, photos, documents, and archives online with one Tanyora link. Set 1-hour, 24-hour, 7-day, 30-day, or no-expiry timers and stay in control.",
      "/file-sharing",
      false,
      {
        jsonLd: [
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Online File Sharing", path: "/file-sharing" },
          ]),
        ],
      },
    ),
  component: FileSharingPage,
});

const capabilities = [
  {
    icon: Link2,
    title: "One Clean Share Link",
    text: "Generate a short tanyora.com/s/ link for any uploaded file and paste it in chats, groups, or channels.",
  },
  {
    icon: Clock,
    title: "Flexible Expiry Timers",
    text: "Choose 1 hour, 24 hours, 7 days, 30 days, or Never expires — or delete a file any time to stop access immediately.",
  },
  {
    icon: Play,
    title: "Smooth Mobile Playback",
    text: "Shared links open in the Tanyora Android app with custom video controls, 10-second skips, and 2x/3x playback speed.",
  },
  {
    icon: ShieldCheck,
    title: "Safety-Checked Distribution",
    text: "Files undergo safety verification before sharing, and anyone can report abusive or infringing content without an account.",
  },
];

function FileSharingPage() {
  return (
    <PublicMarketingLayout crumbs={[{ label: "Online File Sharing" }]}>
      <section className="website-container py-12 md:py-16">
        <div className="max-w-3xl">
          <span className="website-tag"><span />Online File Sharing</span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-foreground md:text-5xl">
            Share Any File Online With One Link
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground md:text-lg">
            Skip email attachment caps and chat compression. Upload once to Tanyora, pick how long your link stays active, and share videos, photos, audio, or documents in seconds.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Button asChild size="lg" className="website-cta">
              <Link to="/auth" search={{ mode: "signup" }}>
                <Share2 aria-hidden="true" />
                Share Your First File
              </Link>
            </Button>
            <Link to="/guides/$slug" params={{ slug: "expiring-file-links-guide" }} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
              Read Expiring Links Guide
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {capabilities.map((item) => (
            <article key={item.title} className="rounded-2xl border bg-card p-6 shadow-sm">
              <span className="website-icon"><item.icon /></span>
              <h2 className="mt-4 text-xl font-bold text-foreground">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
            </article>
          ))}
        </div>

        <div className="mt-14 rounded-2xl border bg-muted/40 p-8">
          <h2 className="text-2xl font-bold text-foreground">How Shared Links Work</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Upload your file on the website dashboard or Android app, copy the share link, and send it anywhere. Recipients opening a link on Android go straight into the Tanyora app; browser visitors are guided to install the Android app.
          </p>
          <div className="mt-5 flex flex-wrap gap-4 text-sm font-semibold text-primary">
            <Link to="/cloud-storage" className="hover:underline">Online Cloud Storage →</Link>
            <Link to="/android-app" className="hover:underline">Download Android App →</Link>
            <Link to="/security" className="hover:underline">Security &amp; Safety →</Link>
          </div>
        </div>
      </section>
    </PublicMarketingLayout>
  );
}