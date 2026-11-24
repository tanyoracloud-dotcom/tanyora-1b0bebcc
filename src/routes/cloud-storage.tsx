import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, FolderOpen, HardDrive, ShieldCheck, Smartphone, Upload } from "lucide-react";
import { PublicMarketingLayout } from "@/components/PublicMarketingLayout";
import { StoreBadges } from "@/components/StoreBadges";
import { Button } from "@/components/ui/button";
import { breadcrumbJsonLd, pageHead } from "@/lib/site";

export const Route = createFileRoute("/cloud-storage")({
  head: () =>
    pageHead(
      "Online Cloud Storage for Videos, Photos & Documents",
      "Upload, organize, and access your videos, photos, audio, documents, and archives in one private cloud library across web and Android.",
      "/cloud-storage",
      false,
      {
        jsonLd: [
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Cloud Storage", path: "/cloud-storage" },
          ]),
        ],
      },
    ),
  component: CloudStoragePage,
});

const highlights = [
  {
    icon: HardDrive,
    title: "Any File Format, Up to 1 TB",
    text: "Keep videos, photos, audio, PDFs, documents, and archives in one library without splitting files across separate tools.",
  },
  {
    icon: FolderOpen,
    title: "Clean Library Organization",
    text: "Rename files, browse by type, and manage your uploads from a fast web dashboard or the Tanyora Android app.",
  },
  {
    icon: ShieldCheck,
    title: "Private Storage & Safety Checks",
    text: "Uploaded files stay in private storage with automated safety scanning and strict acceptable-use enforcement.",
  },
  {
    icon: Smartphone,
    title: "Web Dashboard + Android Access",
    text: "Upload from desktop or phone and keep your entire cloud library synced under one Tanyora account.",
  },
];

function CloudStoragePage() {
  return (
    <PublicMarketingLayout crumbs={[{ label: "Cloud Storage" }]}>
      <section className="website-container py-12 md:py-16">
        <div className="max-w-3xl">
          <span className="website-tag"><span />Online Cloud Storage</span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-foreground md:text-5xl">
            Simple Cloud Storage for Everything You Share
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground md:text-lg">
            Upload your videos, photos, audio, and documents to one organized cloud library. Access your files on the web dashboard and Android app, and share any file with a single link whenever you are ready.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Button asChild size="lg" className="website-cta">
              <Link to="/auth" search={{ mode: "signup" }}>
                <Upload aria-hidden="true" />
                Start Uploading Free
              </Link>
            </Button>
            <Link to="/file-sharing" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
              Explore Online File Sharing
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-6"><StoreBadges /></div>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {highlights.map((item) => (
            <article key={item.title} className="rounded-2xl border bg-card p-6 shadow-sm">
              <span className="website-icon"><item.icon /></span>
              <h2 className="mt-4 text-xl font-bold text-foreground">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
            </article>
          ))}
        </div>

        <div className="mt-14 rounded-2xl border bg-muted/40 p-8">
          <h2 className="text-2xl font-bold text-foreground">Built for Everyday Sharing &amp; Creators</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Whether you are storing personal media or distributing original content to an audience, Tanyora keeps storage simple: unlimited file sharing, flexible link expiration, and optional website creator tools when you want to monetize eligible views.
          </p>
          <div className="mt-5 flex flex-wrap gap-4 text-sm font-semibold text-primary">
            <Link to="/android-app" className="hover:underline">Tanyora Android App →</Link>
            <Link to="/creator-program" className="hover:underline">Website Creator Program →</Link>
            <Link to="/guides/$slug" params={{ slug: "how-to-share-large-files-online" }} className="hover:underline">Large File Sharing Guide →</Link>
          </div>
        </div>
      </section>
    </PublicMarketingLayout>
  );
}