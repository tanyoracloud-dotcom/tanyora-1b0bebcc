import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, Download, FolderOpen, Play, ShieldCheck } from "lucide-react";
import { PublicMarketingLayout } from "@/components/PublicMarketingLayout";
import { StoreBadges } from "@/components/StoreBadges";
import { WebsiteAppPreview } from "@/components/WebsiteAppPreview";
import { breadcrumbJsonLd, pageHead, site } from "@/lib/site";

export const Route = createFileRoute("/android-app")({
  head: () =>
    pageHead(
      "Tanyora Android App — Cloud Storage & Video Player",
      "Open shared Tanyora links, upload files from your phone, download for offline access, and watch videos with 2x and 3x playback controls on Android.",
      "/android-app",
      false,
      {
        jsonLd: [
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Android App", path: "/android-app" },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "Tanyora",
            operatingSystem: "Android",
            applicationCategory: "UtilitiesApplication",
            url: `${site.publicUrl}/android-app`,
            downloadUrl: site.playStoreUrl,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          },
        ],
      },
    ),
  component: AndroidAppPage,
});

const features = [
  {
    icon: Play,
    title: "Custom Video Playback",
    text: "Watch shared videos smoothly with 10-second skip controls, portrait/landscape rotation, and 2x or 3x playback speeds.",
  },
  {
    icon: FolderOpen,
    title: "Your Cloud Library on Mobile",
    text: "Sign in with the same Tanyora account to browse My Files, upload photos or videos from your phone, and manage shared links.",
  },
  {
    icon: Download,
    title: "Direct File Downloads",
    text: "Save files directly to your Android device whenever you need offline access.",
  },
  {
    icon: Clock,
    title: "Expiring Share Links",
    text: "Create share links with 1-hour, 24-hour, 7-day, 30-day, or never-expires timers straight from your library.",
  },
];

function AndroidAppPage() {
  return (
    <PublicMarketingLayout crumbs={[{ label: "Android App" }]}>
      <section className="website-container py-12 md:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <span className="website-tag"><span />Android Application</span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-foreground md:text-5xl">
              Access &amp; Play Shared Files With the Tanyora Android App
            </h1>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground md:text-lg">
              Built for fast, clean cloud file sharing on Android. Open any Tanyora link, stream videos with custom speed controls, and upload files directly from your phone.
            </p>
            <div className="mt-7"><StoreBadges /></div>
            <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
              The Android app focuses purely on cloud storage and file sharing. Creator analytics and payouts stay on the website.
            </p>
          </div>
          <div className="flex justify-center">
            <WebsiteAppPreview screen="home" />
          </div>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {features.map((item) => (
            <article key={item.title} className="rounded-2xl border bg-card p-6 shadow-sm">
              <span className="website-icon"><item.icon /></span>
              <h2 className="mt-4 text-xl font-bold text-foreground">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
            </article>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap gap-4 text-sm font-semibold text-primary">
          <Link to="/cloud-storage" className="hover:underline">Explore Cloud Storage →</Link>
          <Link to="/file-sharing" className="hover:underline">Explore Online File Sharing →</Link>
          <Link to="/faq" className="hover:underline">Help &amp; FAQ →</Link>
        </div>
      </section>
    </PublicMarketingLayout>
  );
}