import type { LucideIcon } from 'lucide-react';

export function MetricCard({ icon: Icon, label, value, note, suffix, tone = 'primary', highlight = false }: {
  icon: LucideIcon; label: string; value: string; note: string; suffix?: string; tone?: 'primary' | 'success' | 'audio' | 'document' | 'blue'; highlight?: boolean;
}) {
  const tones = {
    primary: 'bg-accent text-primary',
    success: 'bg-success/12 text-success',
    audio: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
    document: 'bg-accent text-primary',
    blue: 'bg-blue-500/12 text-blue-600 dark:text-blue-400',
  };
  if (highlight) {
    return <article className="min-w-0 rounded-2xl bg-primary p-5 text-primary-foreground shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium leading-snug text-primary-foreground/90">{label}</p>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary-foreground text-primary"><Icon className="h-4 w-4" aria-hidden="true" /></span>
      </div>
      <p className="mt-3 break-words text-2xl font-bold tabular-nums">{value}{suffix ? <span className="ml-1 text-sm font-normal text-primary-foreground/80">{suffix}</span> : null}</p>
      <p className="mt-1 text-xs text-primary-foreground/80">{note}</p>
    </article>;
  }
  return <article className="account-metric min-w-0 rounded-2xl border bg-card p-5">
    <div className="flex items-start justify-between gap-3">
      <p className="text-sm font-medium leading-snug text-muted-foreground">{label}</p>
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${tones[tone]}`}><Icon className="h-4 w-4" aria-hidden="true" /></span>
    </div>
    <p className="mt-3 break-words text-2xl font-bold tabular-nums">{value}{suffix ? <span className="ml-1 text-sm font-normal text-muted-foreground">{suffix}</span> : null}</p>
    <p className="mt-1 text-xs text-muted-foreground">{note}</p>
  </article>;
}