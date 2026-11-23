import { pageHead } from "@/lib/site";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Wallet, Clock, Check, Loader2, Info } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/StatusBadge";
import { useProfile } from "./route";
import { EarningShareNotice } from "@/components/EarningPercent";
import { money } from "@/lib/format";
import {
  EMPTY_BANK_DETAILS,
  MIN_WITHDRAWAL_USD,
  PAYOUT_METHODS,
  PAYOUT_METHODS_SENTENCE,
  formatBankDetails,
  parseBankDetails,
  payoutMethod,
  validateBankDetails,
  type BankDetails,
  type PayoutValue,
} from "@/lib/payouts";
import { PayoutMethodIcon } from "@/components/account/PayoutMethodIcon";
import { BankDetailsFields } from "@/components/account/BankDetailsFields";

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
  const [bankForm, setBankForm] = useState<BankDetails>({ ...EMPTY_BANK_DETAILS });

  useEffect(() => {
    const saved = savedPayoutDetails(p?.id, method);
    if (method === "bank") {
      setBankForm(parseBankDetails(saved));
    } else {
      setDetails(saved);
    }
  }, [p?.id, method]);

  // Keep wallet balance, processing total and paid total fresh when opening Withdraw or returning to the tab.
  useEffect(() => {
    const refresh = () => {
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["my-withdrawals"] });
    };
    refresh();
    const onVisible = () => { if (document.visibilityState === "visible") refresh(); };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [qc]);

  const { data: wd = [] } = useQuery({
    queryKey: ["my-withdrawals"],
    staleTime: 0,
    refetchOnWindowFocus: true,
    queryFn: async () => (await supabase.from("withdrawals").select("*").order("created_at", { ascending: false }).limit(50)).data ?? [],
  });

  const bal = Number(p?.balance ?? 0);
  const refEarn = Number(p?.referral_earnings ?? 0);
  const paidTotal = Number(p?.paid_total ?? 0);
  const pendingAmt = wd.filter((w) => w.status === "pending" || w.status === "approved" || w.status === "held").reduce((s, w) => s + Number(w.amount), 0);

  async function withdraw(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt < MIN_WITHDRAWAL_USD) { toast.error(`Minimum withdrawal is ${money(MIN_WITHDRAWAL_USD)}`); return; }
    if (amt > bal) { toast.error("Amount exceeds your available balance"); return; }
    let finalDetails = details.trim();
    if (method === "bank") {
      const err = validateBankDetails(bankForm);
      if (err) { toast.error(err); return; }
      finalDetails = formatBankDetails(bankForm);
    } else if (!finalDetails) {
      toast.error("Enter your payout details");
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("request_withdrawal", { _amount: amt, _method: method, _details: finalDetails });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Withdrawal request submitted");
    setAmount("");
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["profile"] }),
      qc.invalidateQueries({ queryKey: ["my-withdrawals"] }),
    ]);
  }

  const currentMethod = payoutMethod(method);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold">Withdraw</h1>
          <p className="mt-1 text-sm font-medium text-muted-foreground">Manage your withdrawal requests here.</p>
        </div>
        <Link to="/website-financial-policy" className="text-xs font-semibold text-primary hover:underline">Creator &amp; financial policy</Link>
      </div>

      <EarningShareNotice />

      <div className="grid gap-4 sm:grid-cols-3">
        <article className="account-metric p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-muted-foreground">Available</span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-accent text-primary"><Wallet className="h-4 w-4" aria-hidden="true" /></span>
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight tabular-nums">
            {money(bal)}
            {refEarn > 0 && <span className="ml-2 text-xs font-semibold text-muted-foreground">+ {money(refEarn)}</span>}
          </p>
        </article>
        <article className="account-metric p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground" title="Withdrawal requests currently being reviewed or processed">
              Processing
              <Info className="h-3.5 w-3.5 text-muted-foreground/80" aria-hidden="true" />
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-amber-500/12 text-amber-600 dark:text-amber-400"><Clock className="h-4 w-4" aria-hidden="true" /></span>
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight tabular-nums">{money(pendingAmt)}</p>
        </article>
        <article className="account-metric p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-muted-foreground">Total Paid</span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-success/12 text-success"><Check className="h-4 w-4" aria-hidden="true" /></span>
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight tabular-nums">{money(paidTotal)}</p>
        </article>
      </div>

      <div className="account-note px-4 py-3 text-sm font-semibold">
        <span className="font-bold">Note:</span> Minimum withdrawal is {money(MIN_WITHDRAWAL_USD)}. Payouts are reviewed and processed weekly (not daily) by the admin team.
      </div>

      <section className="account-card p-6">
        <h2 className="text-lg font-bold">Request Withdrawal</h2>
        <p className="mt-1 text-sm font-medium text-muted-foreground">Minimum {money(MIN_WITHDRAWAL_USD)} · Weekly payouts · Available balance: <span className="font-bold text-foreground">{money(bal)}</span></p>

        <form onSubmit={withdraw} className="mt-5 space-y-4">
          <div>
            <span className="mb-2 block text-sm font-semibold">Payment Method</span>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" role="radiogroup" aria-label="Payment Method">
              {PAYOUT_METHODS.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  role="radio"
                  aria-checked={method === m.value}
                  onClick={() => setMethod(m.value)}
                  className={`flex h-12 items-center gap-2.5 rounded-xl border px-3.5 text-left text-sm transition-all ${method === m.value ? "border-primary bg-accent text-primary font-bold shadow-xs" : "border-border bg-card text-foreground font-semibold hover:border-primary/30 hover:bg-muted/60"}`}
                >
                  <PayoutMethodIcon method={m.value} className="h-6 w-6 shrink-0" />
                  <span className="truncate">{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {method === "bank" ? (
            <div className="space-y-4">
              <div className="sm:max-w-xs">
                <label htmlFor="wd-amount" className="mb-1.5 block text-sm font-semibold">Amount (USD)</label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">$</span>
                  <Input
                    id="wd-amount"
                    inputMode="decimal"
                    type="number"
                    step="0.01"
                    min={MIN_WITHDRAWAL_USD}
                    max={Math.max(MIN_WITHDRAWAL_USD, bal)}
                    required
                    placeholder={MIN_WITHDRAWAL_USD.toFixed(2)}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="h-11 rounded-xl pl-8 font-semibold"
                  />
                </div>
              </div>
              <BankDetailsFields idPrefix="wd" value={bankForm} onChange={setBankForm} required />
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="wd-amount" className="mb-1.5 block text-sm font-semibold">Amount (USD)</label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">$</span>
                  <Input
                    id="wd-amount"
                    inputMode="decimal"
                    type="number"
                    step="0.01"
                  min={MIN_WITHDRAWAL_USD}
                  max={Math.max(MIN_WITHDRAWAL_USD, bal)}
                    required
                  placeholder={MIN_WITHDRAWAL_USD.toFixed(2)}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="h-11 rounded-xl pl-8 font-semibold"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="wd-details" className="mb-1.5 block text-sm font-semibold">{currentMethod?.detailsLabel ?? "Payout details"}</label>
                <Input
                  id="wd-details"
                  required
                  maxLength={300}
                  placeholder={currentMethod?.placeholder}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  className="h-11 rounded-xl font-medium"
                />
              </div>
            </div>
          )}

          <p className={`text-sm font-semibold ${bal >= MIN_WITHDRAWAL_USD ? "text-foreground" : "text-muted-foreground"}`}>
            {bal < MIN_WITHDRAWAL_USD ? `You need at least ${money(MIN_WITHDRAWAL_USD)} available to submit a withdrawal request.` : "You are ready to withdraw. Approved requests are paid weekly."}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button type="submit" disabled={busy || bal < MIN_WITHDRAWAL_USD} className="h-10 rounded-full px-6 font-bold">
              {busy ? <><Loader2 className="h-4 w-4 animate-spin" />Submitting...</> : "Request Withdrawal"}
            </Button>
            {bal >= MIN_WITHDRAWAL_USD && (
              <Button type="button" variant="outline" onClick={() => setAmount(bal.toFixed(2))} className="h-10 rounded-full bg-card px-5 font-semibold">
                Withdraw All ({money(bal)})
              </Button>
            )}
            <Button type="button" variant="outline" asChild className="h-10 rounded-full bg-card px-5 font-semibold">
              <Link to="/profile">Payment Settings</Link>
            </Button>
          </div>
        </form>
      </section>

      <section className="account-card p-6">
        <h2 className="text-lg font-bold">Transaction History</h2>
        <div className="mt-4 space-y-3 md:hidden">
          {wd.length === 0 ? (
            <p className="rounded-xl border px-4 py-8 text-center text-sm font-medium text-muted-foreground">No withdrawal history available.</p>
          ) : wd.map((w) => (
            <article key={w.id} className="rounded-xl border bg-background/60 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-base font-extrabold tabular-nums">{money(Number(w.amount))}</p>
                  <p className="mt-0.5 text-xs font-medium text-muted-foreground">{new Date(w.created_at).toLocaleDateString()}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={w.status} />
                  {w.status === "held" && w.hold_until && (
                    <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                      Until {new Date(w.hold_until).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2 text-sm font-semibold">
                <PayoutMethodIcon method={w.method} className="h-5 w-5 shrink-0" />
                <span>{payoutMethod(w.method)?.label ?? w.method.toUpperCase()}</span>
              </div>
              <p className="mt-1.5 break-words text-xs font-medium text-muted-foreground">{w.account_details ?? "—"}</p>
              {w.admin_note && <p className="mt-1.5 text-xs text-muted-foreground">Remark: {w.admin_note}</p>}
            </article>
          ))}
        </div>
        <div className="mt-4 hidden overflow-x-auto rounded-xl border md:block">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b bg-muted/50 text-xs font-bold text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Details</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Remark</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {wd.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm font-medium text-muted-foreground">No withdrawal history available.</td>
                </tr>
              ) : wd.map((w) => (
                <tr key={w.id}>
                  <td className="px-4 py-3 font-medium text-muted-foreground">{new Date(w.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3 font-bold tabular-nums">{money(Number(w.amount))}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-2 font-semibold">
                      <PayoutMethodIcon method={w.method} className="h-5 w-5 shrink-0" />
                      {payoutMethod(w.method)?.label ?? w.method.toUpperCase()}
                    </span>
                  </td>
                  <td className="max-w-[200px] truncate px-4 py-3 font-medium text-muted-foreground">{w.account_details ?? "—"}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col items-start gap-1">
                      <StatusBadge status={w.status} />
                      {w.status === "held" && w.hold_until && (
                        <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                          Until {new Date(w.hold_until).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="max-w-[180px] truncate px-4 py-3 text-muted-foreground">{w.admin_note ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="rounded-xl border bg-card px-4 py-3.5 text-sm font-medium text-muted-foreground">
        Minimum withdrawal is {money(MIN_WITHDRAWAL_USD)} via {PAYOUT_METHODS_SENTENCE}. Payout requests are reviewed and processed weekly by the Tanyora team.
      </div>
    </div>
  );
}
