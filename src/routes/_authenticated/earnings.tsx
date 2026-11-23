import { pageHead } from "@/lib/site";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Wallet, Clock, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/StatusBadge";
import { useProfile } from "./route";
import { EarningShareNotice } from "@/components/EarningPercent";
import { money } from "@/lib/format";
import { PAYOUT_METHODS, payoutMethod, type PayoutValue } from "@/lib/payouts";

export const Route = createFileRoute("/_authenticated/earnings")({
  head: () => pageHead("Withdraw", "Manage your withdrawal requests and payout history.", undefined, true),
  component: Earnings,
});

function savedPayoutDetails(userId: string | undefined, method: PayoutValue): string {
  if (!userId || typeof window === "undefined") return "";
  try {
    const raw = localStorage.getItem(`tanyora_payout_${userId}`);
    if (!raw) return "";
    const parsed = JSON.parse(raw) as Partial<Record<PayoutValue, string>>;
    return parsed[method] ?? "";
  } catch {
    return "";
  }
}

function Earnings() {
  const { data: p } = useProfile();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PayoutValue>("upi");
  const [details, setDetails] = useState("");

  useEffect(() => {
    setDetails(savedPayoutDetails(p?.id, method));
  }, [p?.id, method]);

  const { data: wd = [] } = useQuery({
    queryKey: ["my-withdrawals"],
    queryFn: async () => (await supabase.from("withdrawals").select("*").order("created_at", { ascending: false }).limit(50)).data ?? [],
  });

  const bal = Number(p?.balance ?? 0);
  const refEarn = Number(p?.referral_earnings ?? 0);
  const paidTotal = Number(p?.paid_total ?? 0);
  const pendingAmt = wd.filter((w) => w.status === "pending" || w.status === "approved").reduce((s, w) => s + Number(w.amount), 0);

  async function withdraw(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt < 5) { toast.error("Minimum withdrawal is $5.00"); return; }
    if (amt > bal) { toast.error("Amount exceeds your available balance"); return; }
    if (!details.trim()) { toast.error("Enter your payout details"); return; }
    setBusy(true);
    const { error } = await supabase.rpc("request_withdrawal", { _amount: amt, _method: method, _details: details.trim() });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Withdrawal request submitted");
    setAmount("");
    qc.invalidateQueries({ queryKey: ["profile"] });
    qc.invalidateQueries({ queryKey: ["my-withdrawals"] });
  }

  const currentMethod = payoutMethod(method);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Withdraw</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage your withdrawal requests here.</p>
        </div>
        <Link to="/website-financial-policy" className="text-xs font-medium text-primary hover:underline">Creator &amp; financial policy</Link>
      </div>

      <EarningShareNotice />

      <div className="grid gap-4 sm:grid-cols-3">
        <article className="account-metric p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-muted-foreground">Available</span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-accent text-primary"><Wallet className="h-4 w-4" aria-hidden="true" /></span>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums">
            {money(bal)}
            {refEarn > 0 && <span className="ml-2 text-xs font-normal text-muted-foreground">incl. {money(refEarn)} ref</span>}
          </p>
        </article>
        <article className="account-metric p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-muted-foreground">Processing</span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-amber-500/12 text-amber-600 dark:text-amber-400"><Clock className="h-4 w-4" aria-hidden="true" /></span>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums">{money(pendingAmt)}</p>
        </article>
        <article className="account-metric p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-muted-foreground">Total Paid</span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-success/12 text-success"><Check className="h-4 w-4" aria-hidden="true" /></span>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums">{money(paidTotal)}</p>
        </article>
      </div>

      <div className="account-note px-4 py-3 text-sm font-medium">
        Note: Minimum withdrawal is $5.00. Requests are reviewed and paid by the admin team.
      </div>

      <section className="account-card p-6">
        <h2 className="text-base font-semibold">Request Withdrawal</h2>
        <p className="mt-1 text-sm text-muted-foreground">Minimum $5.00 · Available balance: {money(bal)}</p>

        <form onSubmit={withdraw} className="mt-5 space-y-4">
          <div>
            <label htmlFor="wd-method" className="mb-1.5 block text-sm font-medium">Payment Method</label>
            <select
              id="wd-method"
              value={method}
              onChange={(e) => setMethod(e.target.value as PayoutValue)}
              className="h-11 w-full rounded-xl border bg-card px-3.5 text-sm font-medium outline-none focus:ring-2 focus:ring-ring"
            >
              {PAYOUT_METHODS.map((m) => (
                <option key={m.value} value={m.value}>{m.label} - Minimum $5.00</option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="wd-amount" className="mb-1.5 block text-sm font-medium">Amount (USD)</label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">$</span>
                <Input
                  id="wd-amount"
                  inputMode="decimal"
                  type="number"
                  step="0.01"
                  min={5}
                  max={Math.max(5, bal)}
                  required
                  placeholder="5.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="h-11 rounded-xl pl-8"
                />
              </div>
            </div>
            <div>
              <label htmlFor="wd-details" className="mb-1.5 block text-sm font-medium">{currentMethod?.detailsLabel ?? "Payout details"}</label>
              <Input
                id="wd-details"
                required
                maxLength={300}
                placeholder={currentMethod?.placeholder}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="h-11 rounded-xl"
              />
            </div>
          </div>

          <p className="text-sm text-muted-foreground">
            {bal < 5 ? "You need at least $5.00 available to submit a withdrawal request." : "You are ready to withdraw."}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button type="submit" disabled={busy || bal < 5} className="h-10 rounded-xl px-5">
              {busy ? <><Loader2 className="h-4 w-4 animate-spin" />Submitting...</> : "Request Withdrawal"}
            </Button>
            {bal >= 5 && (
              <Button type="button" variant="outline" onClick={() => setAmount(bal.toFixed(2))} className="h-10 rounded-xl bg-card px-4">
                Use Full Balance ({money(bal)})
              </Button>
            )}
            <Button type="button" variant="outline" asChild className="h-10 rounded-xl bg-card px-4">
              <Link to="/profile">Payment Settings</Link>
            </Button>
          </div>
        </form>
      </section>

      <section className="account-card p-6">
        <h2 className="text-base font-semibold">Transaction History</h2>
        <div className="mt-4 overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead className="border-b bg-muted/50 text-xs font-semibold text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Details</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {wd.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-muted-foreground">No withdrawal history available.</td>
                </tr>
              ) : wd.map((w) => (
                <tr key={w.id}>
                  <td className="px-4 py-3 text-muted-foreground">{new Date(w.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums">{money(Number(w.amount))}</td>
                  <td className="px-4 py-3">{payoutMethod(w.method)?.label ?? w.method.toUpperCase()}</td>
                  <td className="max-w-[220px] truncate px-4 py-3 text-muted-foreground">{w.admin_note ?? w.account_details ?? "—"}</td>
                  <td className="px-4 py-3 text-right"><StatusBadge status={w.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
