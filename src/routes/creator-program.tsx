import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Bot, Landmark, ShieldCheck, TrendingUp, Users } from "lucide-react";
import { PublicMarketingLayout } from "@/components/PublicMarketingLayout";
import { Button } from "@/components/ui/button";
import { PAYOUT_METHODS_SENTENCE } from "@/lib/payouts";
import { breadcrumbJsonLd, pageHead } from "@/lib/site";

export const Route = createFileRoute("/creator-program")({
  head: () =>
    pageHead(
      "Tanyora Website Creator Program — $4 per 1,000 Eligible Views",
      "Earn $4.00 per 1,000 eligible creator-counted views and 10% referral commission on the Tanyora website. $10 minimum withdrawal with weekly payouts.",
      "/creator-program",
      false,
      {
        jsonLd: [
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Creator Program", path: "/creator-program" },
          ]),
        ],
      },
    ),
  component: CreatorProgramPage,
});

const pillars = [
  {
    icon: TrendingUp,
    title: "$4.00 per 1,000 Eligible Views",
    text: "Track daily, weekly, and monthly eligible creator-counted views in your website dashboard with transparent view-share disclosure.",
  },
  {
    icon: Users,
    title: "10% Referral Commission",
    text: "Share your unique tanyora.com/r/ invitation link and earn 10% on referred creators' eligible view earnings. No signup bonus.",
  },
  {
    icon: Landmark,
    title: "$10 Minimum · Weekly Payouts",
    text: `Withdraw your balance once it reaches $10 via ${PAYOUT_METHODS_SENTENCE}. Requests are reviewed and processed weekly.`,
  },
  {
    icon: Bot,
    title: "Official Telegram Bot Workflows",
    text: "Connect your permanent website API key once to check account stats, upload videos up to 20 MB, and convert share links in Telegram.",
  },
];

function CreatorProgramPage() {
  return (
    <PublicMarketingLayout crumbs={[{ label: "Creator Program" }]}>
      <section className="website-container py-12 md:py-16">
        <div className="max-w-3xl">
          <span className="website-tag"><span />Website Creator Program</span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-foreground md:text-5xl">
            Monetize Eligible Views on the Tanyora Website
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground md:text-lg">
            Share original or permitted files with your audience and track eligible views, referral commissions, and weekly payouts directly in your website dashboard.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Button asChild size="lg" className="website-cta">
              <Link to="/auth" search={{ mode: "signup" }}>
                Join Creator Program
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Link to="/website-financial-policy" className="text-sm font-semibold text-primary hover:underline">
              Read Website Creator &amp; Financial Policy →
            </Link>
          </div>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {pillars.map((item) => (
            <article key={item.title} className="rounded-2xl border bg-card p-6 shadow-sm">
              <span className="website-icon"><item.icon /></span>
              <h2 className="mt-4 text-xl font-bold text-foreground">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
            </article>
          ))}
        </div>

        <div className="mt-14 rounded-2xl border bg-muted/40 p-8">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-bold text-foreground">Fair-Counting &amp; Platform Rules</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Views are limited to one counted view per signed-in viewer per file in a rolling 24-hour window, subject to anti-fraud checks, the disclosed counted-view percentage, and our Terms of Service. Earnings are not guaranteed. Creator tools, referrals, Telegram API keys, and payouts are website-only — the Android app focuses strictly on cloud storage and file sharing.
              </p>
              <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold text-primary">
                <Link to="/guides/$slug" params={{ slug: "creator-earnings-guide" }} className="hover:underline">Creator Earnings Guide →</Link>
                <Link to="/guides/$slug" params={{ slug: "telegram-bot-file-uploads" }} className="hover:underline">Telegram Bot Guide →</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicMarketingLayout>
  );
}