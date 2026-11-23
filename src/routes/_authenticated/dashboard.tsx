import { pageHead } from "@/lib/site";
import { MetricCard } from "@/components/account/MetricCard";
import { ActivityChart, type ChartRange } from "@/components/account/ActivityChart";
import { useInstalledApp } from "@/lib/app-mode";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Cloud, FileText, Film, Music, Image, ArrowUpRight, Coins, FolderOpen, Clock, UploadCloud, Eye, Trophy, HardDrive, File } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { currentUserId } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { useProfile } from "./route";
import { money, formatSize, fileMetadata, countedViews, viewEarnings } from "@/lib/format";
import { useEarningPercent } from "@/components/EarningPercent";
import { ownedFilesOptions } from "@/lib/owned-files";
export const Route = createFileRoute("/_authenticated/dashboard")({ head: () => pageHead("Home", "Your Tanyora files and storage.", undefined, true), component: Dashboard });
function Dashboard() {
  const { data: p } = useProfile();
  const app = useInstalledApp();
  const { userId } = Route.useRouteContext();
  const [viewsRange, setViewsRange] = useState<ChartRange>("week");
  const [earnRange, setEarnRange] = useState<ChartRange>("week");
  const { data: files = [], isPending, isError: filesError, refetch: refetchFiles } = useQuery(ownedFilesOptions(userId));
  const { data: watched = [] } = useQuery({ queryKey: ["recently-watched", userId], queryFn: async () => {
    const uid = await currentUserId(); if (!uid) return [];
    const { data: events, error } = await supabase.from("view_events").select("file_slug, day").eq("viewer_id", uid).order("day", { ascending: false }).limit(10);
    if (error) throw error;
    const slugs = [...new Set((events ?? []).map(e => e.file_slug))].slice(0, 5);
    if (!slugs.length) return [];
    const { data, error: fileError } = await supabase.from("files").select("id,name,file_type,size,views,created_at,slug").in("slug", slugs);
    if (fileError) throw fileError;
    return data ?? [];
  } });
  const { data: trend = [] } = useQuery({ queryKey: ["view-daily-30", userId], enabled: !app, staleTime: 60_000, queryFn: async () => {
    const uid = await currentUserId(); if (!uid) return [];
    const since = new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10);
    const { data, error } = await supabase.from("view_daily").select("day, views").eq("owner_id", uid).gte("day", since);
    if (error) throw error;
    return data ?? [];
  } });
  const pct = useEarningPercent().data?.percent ?? 100;
  const used = files.reduce((s, f) => s + Number(f.size ?? 0), 0);
  const categories = [
    { label: "Documents", kind: "pdf", icon: FileText, tone: "category-document" },
    { label: "Images", kind: "image", icon: Image, tone: "category-image" },
    { label: "Videos", kind: "video", icon: Film, tone: "category-video" },
    { label: "Music", kind: "audio", icon: Music, tone: "category-audio" },
  ] as const;
  const recentSection = <section><div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">Recent files</h2><Button variant="link" asChild><Link to="/content">View all</Link></Button></div>{filesError ? <div role="alert" className="py-6"><p>Could not load your files.</p><Button variant="outline" className="mt-3" onClick={() => void refetchFiles()}>Try again</Button></div> : (() => {
    const ownIds = new Set(files.map(f => f.id));
    const recent = [
      ...files.map(f => ({ ...f, kind: "yours" as const })),
      ...watched.filter(w => !ownIds.has(w.id)).map(w => ({ ...w, kind: "watched" as const })),
    ].sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at)).slice(0, 5);
    return recent.length ? <div className="divide-y">{recent.map(f => <Link key={`${f.kind}-${f.id}`} to={f.kind === "yours" ? "/content" : "/s/$slug"} params={f.kind === "watched" ? { slug: f.slug } : {}} className="flex items-center gap-3 py-4"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-accent text-primary">{f.file_type === "video" ? <Film className="h-6 w-6" /> : f.file_type === "image" ? <Image className="h-6 w-6" /> : f.file_type === "audio" ? <Music className="h-6 w-6" /> : <FileText className="h-6 w-6" />}</span><div className="min-w-0 flex-1"><p className="truncate font-medium">{f.name}</p><p className="text-xs leading-relaxed text-muted-foreground">{f.kind === "watched" ? "Watched · " : ""}{fileMetadata(f, app, pct)}</p></div><ArrowUpRight className="h-5 w-5 text-muted-foreground" /></Link>)}</div> : <div className="py-8 text-center"><FolderOpen className="mx-auto h-12 w-12 text-muted-foreground" /><p className="mt-3 font-medium">{isPending ? "Loading your files…" : "No files yet"}</p><Button variant="link" asChild className="mt-2"><Link to="/content" search={{ upload: "document" }}>Upload a file</Link></Button></div>;
  })()}</section>;
  if (app) return <div className="space-y-7">
    <div className="hidden lg:block"><h1 className="text-3xl font-bold">Your cloud</h1><p className="mt-1 text-muted-foreground">{p?.display_name ? `Welcome back, ${p.display_name}` : "Welcome to Tanyora"}</p></div>
    <section className="app-storage-card rounded-2xl border p-5 shadow-sm">{(() => {
      const total = 1024 ** 4; // Free plan: 1 TB
      const pct = Math.min(100, Math.round((used / total) * 100));
      return <>
        <div className="flex items-center gap-4">
          <div className="ml-auto flex items-center gap-3"><h2 className="font-semibold">Storage</h2><span className="grid h-11 w-11 place-items-center rounded-xl bg-card text-primary shadow-sm"><Cloud className="h-5 w-5" /></span></div>
        </div>
        <div className="app-storage-track mt-5 h-2 overflow-hidden rounded-full"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.max(pct, 2)}%` }} /></div>
        <div className="mt-3 flex items-center justify-between text-sm"><span className="font-semibold text-primary">{pct}%</span><span className="text-muted-foreground">{isPending ? "Loading…" : `${formatSize(used)} of 1 TB used`}</span></div>
      </>;
    })()}</section>
    <section><h2 className="mb-4 text-lg font-semibold">Categories</h2><div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{categories.map(c => <Button key={c.kind} variant="ghost" asChild className={`category-tile ${c.tone} h-auto items-start justify-start rounded-lg p-5`}><Link to="/content" search={{ kind: c.kind }}><span className="flex min-h-32 w-full flex-col items-start"><span className="mb-5 grid h-12 w-12 place-items-center rounded-lg bg-card/70"><c.icon className="h-6 w-6" /></span><span className="text-base font-semibold">{c.label}</span><span className="mt-1 text-sm">{files.filter(f => f.file_type === c.kind).length} files</span></span></Link></Button>)}</div></section>
    {recentSection}
  </div>;
  // Website dashboard — Flezen-style overview with real Tanyora data
  const nowMonth = new Date().toISOString().slice(0, 7);
  const monthViews = countedViews(trend.filter(r => r.day.startsWith(nowMonth)).reduce((s, r) => s + r.views, 0), pct);
  const monthEarnings = viewEarnings(monthViews);
  const totalCountedViews = files.reduce((s, f) => s + countedViews(f.views ?? 0, pct), 0);
  const buildPoints = (range: ChartRange) => {
    const days = range === "day" ? 2 : range === "week" ? 7 : 30;
    return Array.from({ length: days }, (_, i) => {
      const date = new Date(Date.now() - (days - 1 - i) * 864e5);
      const key = date.toISOString().slice(0, 10);
      const label = range === "day"
        ? (i === 0 ? "Yesterday" : "Today")
        : range === "week"
          ? date.toLocaleDateString("en", { weekday: "short" })
          : date.toLocaleDateString("en", { day: "numeric", month: "short" });
      return { label, value: trend.filter(r => r.day === key).reduce((sum, r) => sum + countedViews(r.views, pct), 0) };
    });
  };
  const viewPoints = buildPoints(viewsRange);
  const earnPoints = buildPoints(earnRange).map(pt => ({ ...pt, value: Number(viewEarnings(pt.value).toFixed(3)) }));
  const storageBuckets = [
    { label: "Videos", kind: "video", icon: Film, tile: "storage-tile-video" },
    { label: "Images", kind: "image", icon: Image, tile: "storage-tile-image" },
    { label: "Audios", kind: "audio", icon: Music, tile: "storage-tile-audio" },
    { label: "Documents", kind: "pdf", icon: FileText, tile: "storage-tile-document" },
    { label: "Other", kind: "other", icon: File, tile: "storage-tile-other" },
  ];
  return <div className="space-y-6">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold">Welcome back!</h1>
        <p className="mt-1 text-sm text-muted-foreground">Here's what's happening with your files today</p>
        <span className="account-note mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />Dashboard reflects eligible views at $4.00 per 1,000 views.
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-2.5">
        <Button asChild className="h-10 gap-2 rounded-xl px-4">
          <Link to="/upload"><UploadCloud className="h-4 w-4" />Upload File</Link>
        </Button>
        <Button variant="outline" asChild className="h-10 gap-2 rounded-xl bg-card px-4">
          <Link to="/content"><FolderOpen className="h-4 w-4" />My Files</Link>
        </Button>
      </div>
    </div>

    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      <MetricCard icon={Eye} label="Current Month Views" value={monthViews.toLocaleString()} note="Eligible views this month" tone="primary" />
      <MetricCard icon={Coins} label="Current Month Earnings" value={money(monthEarnings)} note="$4.00 per 1,000 views" tone="blue" />
      <MetricCard icon={HardDrive} label="Storage Used" value={formatSize(used)} suffix="/ ∞" note="Total storage used" tone="primary" />
      <MetricCard icon={FileText} label="Total Files" value={files.length.toLocaleString()} note="Total uploaded files" tone="blue" />
      <MetricCard icon={Trophy} label="Total Views" value={totalCountedViews.toLocaleString()} note="All-time unique views" highlight />
    </div>

    <div className="grid gap-6 lg:grid-cols-2">
      <ActivityChart title="Views Analytics" points={viewPoints} range={viewsRange} onRange={setViewsRange} />
      <ActivityChart title="Earnings Analytics" points={earnPoints} range={earnRange} onRange={setEarnRange} money />
    </div>

    <section className="account-card p-6">
      <h2 className="text-base font-semibold">Storage Management</h2>
      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Storage Usage</span>
        <span className="font-semibold tabular-nums">{formatSize(used)} / ∞</span>
      </div>
      <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-muted">
        <div className="storage-bar-fill h-full rounded-full transition-all" style={{ width: used > 0 ? "100%" : "100%" }} />
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {storageBuckets.map(b => {
          const size = files.filter(f => b.kind === "other" ? !["video", "image", "audio", "pdf"].includes(f.file_type) : f.file_type === b.kind).reduce((s, f) => s + Number(f.size ?? 0), 0);
          const share = used ? ((size / used) * 100).toFixed(1) : "0.0";
          return (
            <Link key={b.kind} to="/content" search={b.kind === "other" ? {} : { kind: b.kind as "video" | "image" | "audio" | "pdf" }} className={`${b.tile} flex flex-col justify-between rounded-2xl p-4 transition-opacity hover:opacity-90`}>
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-card/80"><b.icon className="h-4 w-4" aria-hidden="true" /></span>
                <span className="text-sm font-medium text-foreground">{b.label}</span>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <strong className="text-base font-bold text-foreground tabular-nums">{formatSize(size)}</strong>
                <span className="text-xs text-muted-foreground tabular-nums">{share}%</span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  </div>;
}
