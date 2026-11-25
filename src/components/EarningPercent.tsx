import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VIEW_RATE_PER_1000 } from "@/lib/format";
export { VIEW_RATE_PER_1000 } from "@/lib/format";

export function useEarningPercent() {
  return useQuery({
    queryKey: ["earning-percent"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("current_earning_percent");
      if (error) throw error;
      const row = data?.[0];
      return { percent: Number(row?.earning_percent ?? 100), updatedAt: row?.updated_at ?? null };
    },
    staleTime: 60_000,
  });
}

/** Admin control: share of each eligible view's earning that is paid to creators. */
export function AdminEarningPercent() {
  const { data } = useEarningPercent();
  const qc = useQueryClient();
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (data) setValue(String(data.percent)); }, [data]);
  const n = Number(value);
  const valid = value !== "" && n >= 1 && n <= 100;
  async function save() {
    if (!valid) return;
    setSaving(true);
    const { error } = await supabase.rpc("admin_set_earning_percent", { _percent: n });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`Counted views set to ${n}%`);
    qc.invalidateQueries({ queryKey: ["earning-percent"] });
  }
  return (
    <div className="rounded-2xl border bg-card p-5">
      <p className="text-sm font-semibold">Counted views percentage</p>
      <p className="mt-1 text-xs text-muted-foreground">Share of recorded views that are counted and paid to creators at {VIEW_RATE_PER_1000}.00 USD per 1,000. The admin panel always shows full recorded views. Applies from the moment you save until you change it.</p>
      <div className="mt-4 flex items-center gap-2">
        <Input type="number" min={1} max={100} step={0.5} value={value} onChange={(e) => setValue(e.target.value)} className="w-28" aria-label="Counted views percent" />
        <span className="text-sm text-muted-foreground">%</span>
        <Button size="sm" className="rounded-xl" disabled={!valid || saving || n === data?.percent} onClick={save}>{saving ? "Saving…" : "Save"}</Button>
      </div>
      {valid && <p className="mt-2 text-xs text-muted-foreground">Example: 100 recorded views → {Math.floor(n)} counted views for the creator.</p>}
      {!valid && value !== "" && <p className="mt-2 text-xs text-destructive">Enter a value between 1 and 100.</p>}
    </div>
  );
}

/** Creator-facing disclosure of the current earning share. */
export function EarningShareNotice() {
  const { data } = useEarningPercent();
  if (!data) return null;
  return (
    <div className="rounded-2xl border bg-card p-4 text-sm">
      <p className="font-semibold">Views are paid at {VIEW_RATE_PER_1000}.00 USD per 1,000 counted views</p>
      <p className="mt-1 text-xs text-muted-foreground">Counted views are the views that remain after Tanyora’s validity and advertising-revenue adjustment, as described in the Terms of Service.</p>
    </div>
  );
}
