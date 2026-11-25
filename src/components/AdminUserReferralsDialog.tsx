import { useQuery } from "@tanstack/react-query";
import { Eye, Users, ArrowUpRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { money } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const nf = new Intl.NumberFormat("en-US");
const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

export type AdminUserSummary = {
  id: string;
  name: string;
  email: string | null;
  totalViews: number;
  fileCount: number;
  referralCount: number;
  referralEarnings: number;
  referrerName: string | null;
  referrerEmail: string | null;
};

export function AdminUserReferralsDialog({
  user,
  onClose,
  onSearchUser,
}: {
  user: AdminUserSummary | null;
  onClose: () => void;
  onSearchUser: (email: string) => void;
}) {
  const { data: referrals = [], isLoading } = useQuery({
    queryKey: ["admin-user-referrals", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_user_referrals", { _user_id: user!.id });
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <Dialog open={!!user} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle>{user?.name}</DialogTitle>
          <DialogDescription>{user?.email || "No email on file"}</DialogDescription>
        </DialogHeader>

        {user && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Metric label="Total views" value={nf.format(user.totalViews)} />
              <Metric label="Files" value={nf.format(user.fileCount)} />
              <Metric label="Referred users" value={nf.format(user.referralCount)} />
              <Metric label="Referral earnings" value={money(user.referralEarnings)} />
            </div>

            {user.referrerEmail && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/40 px-3.5 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Referred by</p>
                  <p className="truncate font-medium">
                    {user.referrerName || user.referrerEmail}
                    {user.referrerName && <span className="ml-1.5 text-xs text-muted-foreground">({user.referrerEmail})</span>}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 rounded-lg text-xs"
                  onClick={() => {
                    onSearchUser(user.referrerEmail!);
                    onClose();
                  }}
                >
                  Inspect referrer <ArrowUpRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}

            <div>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Referred users ({referrals.length})
                </h3>
              </div>

              <div className="overflow-hidden rounded-xl border">
                {isLoading ? (
                  <div className="space-y-2 p-3">
                    {[0, 1, 2].map((i) => <Skeleton key={i} className="h-12 w-full rounded-lg" />)}
                  </div>
                ) : referrals.length === 0 ? (
                  <div className="flex flex-col items-center gap-1.5 p-8 text-center text-muted-foreground">
                    <Users className="h-6 w-6" />
                    <p className="text-sm">This user has not referred anyone yet.</p>
                  </div>
                ) : (
                  <ul className="divide-y">
                    {referrals.map((r) => {
                      const label = r.display_name || r.email || "User";
                      return (
                        <li key={r.referred_id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{label}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {r.email || "No email"} · Joined {fmtDate(r.joined_at)}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-lg bg-muted/70 px-2.5 py-1 text-xs font-semibold tabular-nums">
                              <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                              {nf.format(Number(r.total_views))} views
                            </span>
                            <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-primary">
                              {money(Number(r.commission_earned))} comm.
                            </span>
                            {r.email && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 rounded-lg px-2 text-xs"
                                onClick={() => {
                                  onSearchUser(r.email!);
                                  onClose();
                                }}
                              >
                                View
                              </Button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/60 px-3 py-2 text-center">
      <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-0.5 truncate text-base font-bold tabular-nums">{value}</div>
    </div>
  );
}