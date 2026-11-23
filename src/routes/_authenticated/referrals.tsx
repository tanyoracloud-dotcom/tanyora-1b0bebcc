import { pageHead } from "@/lib/site";
import { referralLink } from "@/lib/referrals";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Copy, Wallet, Users, Check, Coins } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "./route";
import { money } from "@/lib/format";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/referrals")({
  head: () => pageHead("Referrals", "Invite friends and earn.", undefined, true),
  component: Referrals,
});

function Referrals() {
  const { data: p } = useProfile();
  const { data: people = [], isPending } = useQuery({
    queryKey: ["my-referrals"],
    queryFn: async () => (await supabase.rpc("my_referrals")).data ?? [],
  });
  const { data: invitedCount = people.length } = useQuery({
    queryKey: ["my-referral-count", p?.id],
    enabled: Boolean(p?.id),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_referral_count");
      if (error) throw error;
      return data ?? 0;
    },
  });
  const code = p?.referral_random_code ?? p?.referral_letter_code ?? p?.referral_short_code ?? p?.referral_code ?? "";
  const link = referralLink(code);
  const refTotal = Number(p?.referral_earnings ?? 0);
  const avail = Number(p?.balance ?? 0);
  const paid = Number(p?.paid_total ?? 0);

  const stats = [
    { icon: Users, label: "Referred Users", value: String(invitedCount), tone: "bg-accent text-primary" },
    { icon: Coins, label: "Total Earning", value: money(refTotal), tone: "bg-blue-500/12 text-blue-600 dark:text-blue-400" },
    { icon: Wallet, label: "Available Balance", value: money(avail), tone: "bg-success/12 text-success" },
    { icon: Check, label: "Paid Earnings", value: money(paid), tone: "bg-blue-500/12 text-blue-600 dark:text-blue-400" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">Referrals</h1>
          <span className="rounded-full bg-success/12 px-3 py-1 text-xs font-semibold text-success">10% Reward</span>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">Invite friends and earn 10% commission on their eligible view earnings.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <article key={s.label} className="account-metric p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-muted-foreground">{s.label}</span>
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${s.tone}`}><s.icon className="h-4 w-4" aria-hidden="true" /></span>
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums">{s.value}</p>
          </article>
        ))}
      </div>

      <div className="account-note px-4 py-3 text-sm font-medium">
        Note: Commission is credited automatically from your referred creators' eligible view earnings. Signing up alone earns no bonus.
      </div>

      <section className="account-card p-6">
        <h2 className="text-base font-semibold">Your Referral Code &amp; Link</h2>
        <p className="mt-1 text-sm text-muted-foreground">Share your code or copy the direct signup link.</p>
        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="rounded-xl border bg-muted/30 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Referral Link</p>
            <div className="mt-2.5 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-xl border bg-card px-3.5 py-2.5 font-mono text-sm">{link || "—"}</code>
              <Button
                type="button"
                disabled={!link}
                className="h-10 shrink-0 gap-1.5 rounded-xl px-4"
                onClick={async () => { try { await navigator.clipboard.writeText(link); toast.success("Link copied"); } catch { toast.error("Copy unavailable"); } }}
              >
                <Copy className="h-4 w-4" />Copy
              </Button>
            </div>
          </div>
          <div className="rounded-xl border bg-muted/30 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Referral Code</p>
            <p className="mt-3 font-mono text-lg font-bold tracking-wider">{code || "—"}</p>
          </div>
        </div>
      </section>

      <section className="account-card p-6">
        <h2 className="text-base font-semibold">Referred Users</h2>
        {people.length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-medium text-foreground">{isPending ? "Loading…" : "No referred users yet."}</p>
            <p className="mt-1 text-sm text-muted-foreground">Share your referral link to invite your first user.</p>
          </div>
        ) : (
          <ul className="mt-4 divide-y rounded-xl border">
            {people.map((x, i) => (
              <li key={i} className="flex items-center gap-3 px-4 py-3.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-sm font-semibold text-primary">{x.name[0]?.toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{x.name}</p>
                  <p className="text-xs text-muted-foreground">Joined {new Date(x.joined).toLocaleDateString()}</p>
                </div>
                <span className="text-sm font-semibold tabular-nums">{money(Number(x.earned))}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
