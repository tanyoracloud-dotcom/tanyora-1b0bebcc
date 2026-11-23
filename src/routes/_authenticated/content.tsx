import { pageHead, site } from "@/lib/site";
import { currentUserId } from "@/lib/session";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Copy, Trash2, Film, Music, FileText, Link2, Image as ImageIcon, FolderOpen, Upload, MoreVertical, Share2, Info, Pencil, Clock, Eye, Search, LayoutGrid, List, ArrowUpDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { fileKind, formatSize, formatFileDate, countedViews } from "@/lib/format";
import { useEarningPercent } from "@/components/EarningPercent";
import { useInstalledApp } from "@/lib/app-mode";
import { sharingAllowed, safetyLabel, UNSUPPORTED_UPLOAD } from "@/lib/content-safety";
import { ownedFilesOptions } from "@/lib/owned-files";

export const Route = createFileRoute("/_authenticated/content")({
  validateSearch: z.object({ kind: z.enum(["pdf", "video", "audio", "image", "link"]).optional(), upload: z.enum(["video", "audio", "image", "document"]).optional() }),
  head: () => pageHead("My Content", "Upload and manage your shared files.", undefined, true),
  component: Content,
});

const icons = { video: Film, audio: Music, pdf: FileText, other: FileText, link: Link2, image: ImageIcon };

const typeStyles: Record<string, string> = {
  video: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  audio: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  image: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  pdf: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  link: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  other: "bg-muted text-muted-foreground",
};

type FileRow = {
  id: string;
  name: string;
  file_type: string;
  size: number;
  views: number;
  created_at: string;
  storage_path: string | null;
  slug: string;
  source: string;
  moderation_status?: string;
  scan_status?: string;
};

function Content() {
  const viewPct = useEarningPercent().data?.percent ?? 100;
  const { kind, upload } = Route.useSearch();
  const qc = useQueryClient();
  const app = useInstalledApp();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (upload) input.current?.click(); }, [upload]);
  const [uploading, setUploading] = useState<{ name: string; size: number; step: string; pct: number } | null>(null);
  const [active, setActive] = useState<FileRow | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [pickingExpiry, setPickingExpiry] = useState(false);
  const [showingDetails, setShowingDetails] = useState(false);
  const [makingLink, setMakingLink] = useState(false);
  const [query, setQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<"all" | "original" | "converted">("all");
  const [sortBy, setSortBy] = useState<"name" | "date" | "views" | "size">("date");
  const [sortAsc, setSortAsc] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const { userId } = Route.useRouteContext();
  const { data: files = [], isPending, isError, refetch } = useQuery(ownedFilesOptions(userId));

  async function onFiles(list: FileList | null) {
    if (!list) return;
    const uid = await currentUserId();
    if (!uid) return;
    const arr = Array.from(list);
    for (let i = 0; i < arr.length; i++) {
      const f = arr[i];
      if (!f) continue;
      if (UNSUPPORTED_UPLOAD.test(f.name)) { toast.error("This file type is blocked for safety"); continue; }
      if (f.size > 1024 ** 4) { toast.error("File too large", { description: `${f.name} is over the 1 TB limit` }); continue; }
      setUploading({ name: f.name, size: f.size, step: arr.length > 1 ? `${i + 1} of ${arr.length}` : "", pct: 5 });
      const tick = setInterval(() => setUploading((u) => (u ? { ...u, pct: Math.min(92, u.pct + (95 - u.pct) * 0.08) } : u)), 300);
      const path = `${uid}/${crypto.randomUUID()}-${f.name.replace(/[^\w.-]/g, "_")}`;
      const { error } = await supabase.storage.from("files").upload(path, f, { contentType: f.type || "application/octet-stream" });
      clearInterval(tick);
      if (error) { toast.error("Upload failed", { description: error.message }); continue; }
      setUploading((u) => (u ? { ...u, pct: 100 } : u));
      const { error: e2 } = await supabase.from("files").insert({
        owner_id: uid, name: f.name, file_type: fileKind(f.type), mime: f.type, size: f.size, storage_path: path, source: "original",
      });
      if (e2) toast.error("Upload failed", { description: e2.message });
      else toast.success(`${f.name} uploaded`, { description: "Sharing starts only after a complete safety check. Files beyond scanning limits remain private." });
    }
    setUploading(null);
    if (input.current) input.current.value = "";
    qc.invalidateQueries({ queryKey: ["files"] });
  }

  async function rename(f: FileRow) {
    const name = newName.trim();
    if (!name) { toast.error("Enter a file name"); return; }
    if (name.length > 120) { toast.error("Name is too long"); return; }
    setSavingName(true);
    const { error } = await supabase.from("files").update({ name }).eq("id", f.id);
    setSavingName(false);
    if (error) { toast.error("Could not rename", { description: error.message }); return; }
    toast.success("Renamed", { description: name });
    setRenaming(false);
    setActive(null);
    qc.invalidateQueries({ queryKey: ["files"] });
  }

  async function remove(f: FileRow) {
    setActive(null);
    if (f.storage_path) await supabase.storage.from("files").remove([f.storage_path]);
    await supabase.from("files").delete().eq("id", f.id);
    qc.invalidateQueries({ queryKey: ["files"] });
    toast.success("Moved to trash", { description: f.name });
  }

  function copyLink(f: FileRow) {
    if (!sharingAllowed(f)) { toast.error(safetyLabel(f)); return; }
    setActive(null);
    navigator.clipboard.writeText(`${site.shareUrl}/s/${f.slug}`);
    toast.success("Link copied");
  }

  const EXPIRY_OPTIONS: { label: string; hours: number | null }[] = [
    { label: "1 hour", hours: 1 },
    { label: "24 hours", hours: 24 },
    { label: "7 days", hours: 24 * 7 },
    { label: "30 days", hours: 24 * 30 },
    { label: "Never expires", hours: null },
  ];

  async function generateLink(f: FileRow, hours: number | null, label: string) {
    if (!sharingAllowed(f)) { toast.error(safetyLabel(f)); return; }
    setMakingLink(true);
    const expires_at = hours === null ? null : new Date(Date.now() + hours * 3600_000).toISOString();
    const { error } = await supabase.from("files").update({ expires_at }).eq("id", f.id);
    setMakingLink(false);
    if (error) { toast.error("Could not create the link", { description: error.message }); return; }
    const url = `${site.shareUrl}/s/${f.slug}`;
    setPickingExpiry(false);
    setActive(null);
    qc.invalidateQueries({ queryKey: ["files"] });
    toast.success("Link ready", { description: hours === null ? "This link never expires." : `This link stops working after ${label}.` });
    if (navigator.share) {
      try {
        await navigator.share({ title: f.name, url });
        return;
      } catch (e) {
        // User closed the device share sheet — nothing more to do.
        if (e instanceof DOMException && e.name === "AbortError") return;
        // Any other failure falls through to the copy fallback below.
      }
    }
    try { await navigator.clipboard.writeText(url); toast.success("Link copied"); } catch { /* clipboard may be unavailable */ }
  }

  const rawQuery = query.trim();
  const querySlug = rawQuery.match(/\/s\/([A-Za-z0-9_-]{4,64})/)?.[1]?.toLowerCase() ?? "";
  const queryLower = rawQuery.toLowerCase();
  const shown = files.filter((f) => (!kind || f.file_type === kind))
    .filter((f) => app || sourceFilter === "all" || (f.source ?? "original") === sourceFilter)
    .filter((f) => {
      if (app || !rawQuery) return true;
      if (querySlug) return f.slug.toLowerCase() === querySlug;
      return f.name.toLowerCase().includes(queryLower) || f.slug.toLowerCase().includes(queryLower);
    })
    .sort((a, b) => {
      if (app) return 0;
      const dir = sortAsc ? 1 : -1;
      if (sortBy === "name") return a.name.localeCompare(b.name) * dir;
      if (sortBy === "views") return ((a.views ?? 0) - (b.views ?? 0)) * dir;
      if (sortBy === "size") return ((a.size ?? 0) - (b.size ?? 0)) * dir;
      return (+new Date(a.created_at) - +new Date(b.created_at)) * dir;
    });

  return (
    <div className={app ? "mx-auto w-full max-w-3xl" : "w-full space-y-6"}>
      <div className={app ? "hidden items-center justify-between lg:flex" : "flex flex-wrap items-start justify-between gap-4"}>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Files</h1>
          <p className="mt-1 text-sm text-muted-foreground">{app ? "Your uploaded files." : "View and manage your uploaded files."}</p>
        </div>
        {app
          ? <Button className="gap-2" onClick={() => input.current?.click()} disabled={!!uploading}><Upload className="h-4 w-4" />Upload files</Button>
          : <Button asChild className="h-10 gap-2 rounded-xl px-5"><Link to="/upload"><Upload className="h-4 w-4" />Upload</Link></Button>}
      </div>
      {!app && <>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Search files" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by file name or share link..." className="h-10 w-full rounded-xl border bg-card pl-10 pr-4 text-sm" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Sort files by"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "name" | "date" | "views" | "size")}
              className="h-10 rounded-xl border bg-card px-3 text-sm font-medium outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="date">Date</option>
              <option value="name">Name</option>
              <option value="views">Views</option>
              <option value="size">Size</option>
            </select>
            <Button type="button" variant="outline" size="sm" onClick={() => setSortAsc((v) => !v)} className="h-10 gap-1.5 rounded-xl bg-card px-3.5 text-sm">
              <ArrowUpDown className="h-3.5 w-3.5" />{sortAsc ? "Asc" : "Desc"}
            </Button>
            <div className="flex rounded-xl border bg-card p-1">
              <button type="button" aria-label="Grid view" onClick={() => setViewMode("grid")} className={`grid h-8 w-8 place-items-center rounded-lg transition-colors ${viewMode === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}><LayoutGrid className="h-4 w-4" /></button>
              <button type="button" aria-label="List view" onClick={() => setViewMode("list")} className={`grid h-8 w-8 place-items-center rounded-lg transition-colors ${viewMode === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}><List className="h-4 w-4" /></button>
            </div>
            <div className="flex rounded-xl border bg-card p-1">
              {(["all", "original", "converted"] as const).map((s) => (
                <button key={s} type="button" aria-pressed={sourceFilter === s} onClick={() => setSourceFilter(s)} className={`h-8 rounded-lg px-3 text-xs font-medium capitalize transition-colors ${sourceFilter === s ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>{s}</button>
              ))}
            </div>
          </div>
        </div>
      </>}
      {kind && <div className="flex items-center justify-between"><h2 className="font-semibold capitalize">{kind === "pdf" ? "Documents" : kind}</h2><Button variant="link" asChild><Link to="/content">All files</Link></Button></div>}

      {/* Upload (hidden input — triggered by the + button or the desktop Upload button) */}
      <input ref={input} type="file" accept={upload === "video" ? "video/*" : upload === "audio" ? "audio/*" : upload === "image" ? "image/*" : upload === "document" ? ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt" : "video/*,audio/*,image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"} multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
      {uploading && app && (
        <div role="status" aria-live="polite" className="fixed inset-x-3 bottom-24 z-40 mx-auto max-w-md rounded-2xl border bg-card p-4 shadow-xl md:bottom-6">
          <div className="flex items-center gap-3">
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Upload className="h-5 w-5 animate-bounce" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate text-sm font-semibold">{uploading.name}</p>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-primary">{Math.round(uploading.pct)}%</span>
              </div>
              <p className="text-xs text-muted-foreground">{formatSize(uploading.size)}{uploading.step ? ` · File ${uploading.step}` : ""} · {uploading.pct >= 100 ? "Finishing up" : "Uploading"}</p>
            </div>
          </div>
          <Progress value={uploading.pct} className="mt-3 h-1.5" />
        </div>
      )}

      {/* File list — TeraBox-style cards */}
      {isError ? <div role="alert" className="py-8 text-center"><p>Could not load your files.</p><Button variant="outline" className="mt-3" onClick={() => void refetch()}>Try again</Button></div> : isPending ? <p role="status" className="py-8 text-center text-muted-foreground">Loading your files…</p> : shown.length === 0 ? (
        app ? (
          <div className="mt-1 rounded-2xl border bg-card px-6 py-14 text-center shadow-sm">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-primary/10"><FolderOpen className="h-8 w-8 text-primary" /></span>
            <p className="mt-5 text-[15px] font-semibold">Your folder is empty</p>
            <p className="mx-auto mt-1.5 max-w-xs text-sm leading-relaxed text-muted-foreground">Tap the + button below to upload your first video, photo or document. Once it's here, tap the ⋮ menu to copy its share link.</p>
          </div>
        ) : (
          <div className="py-24 text-center text-sm text-muted-foreground">No files uploaded yet.</div>
        )
      ) : !app && viewMode === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((f) => {
            const Icon = icons[f.file_type as keyof typeof icons] ?? FileText;
            const style = typeStyles[f.file_type] ?? typeStyles["other"];
            return (
              <div key={f.id} className="account-card flex flex-col justify-between p-4">
                <div className="flex items-start gap-3">
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${style}`}><Icon className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{f.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{f.storage_path ? `${formatSize(f.size)} · ` : ""}{formatFileDate(f.created_at)}</p>
                  </div>
                  <Button type="button" variant="ghost" size="icon" aria-label="File options" className="h-8 w-8 shrink-0 rounded-full" onClick={() => setActive(f)}>
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </div>
                <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5 tabular-nums"><Eye className="h-3.5 w-3.5" />{countedViews(f.views ?? 0, viewPct)} views</span>
                  <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5 rounded-lg px-2.5 text-xs font-medium text-primary" onClick={() => copyLink(f)}>
                    <Copy className="h-3.5 w-3.5" />Copy Link
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-1 space-y-2.5">
          <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{shown.length} {shown.length === 1 ? "item" : "items"}</p>
          {shown.map((f) => {
            const Icon = icons[f.file_type as keyof typeof icons] ?? FileText;
            const style = typeStyles[f.file_type] ?? typeStyles["other"];
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setActive(f)}
                className="flex w-full items-center gap-3 rounded-2xl border bg-card p-3.5 text-left shadow-sm transition-colors hover:bg-muted/40 active:bg-muted/60"
              >
                <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${style}`}><Icon className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{f.name}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {f.storage_path ? `${formatSize(f.size)} · ` : ""}{formatFileDate(f.created_at)}
                    {` · ${safetyLabel(f)}`}
                  </span>
                </span>
                {!app && <span className="hidden shrink-0 items-center gap-1.5 text-xs text-muted-foreground sm:flex"><Eye className="h-3.5 w-3.5" />{countedViews(f.views ?? 0, viewPct)}</span>}
                {!app && <span className="hidden shrink-0 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium capitalize text-muted-foreground sm:inline-block">{f.source ?? "original"}</span>}
                {!app && <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => { e.stopPropagation(); copyLink(f); }}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); copyLink(f); } }}
                  className="hidden shrink-0 items-center gap-1.5 rounded-xl border bg-card px-3 py-2 text-sm font-medium text-primary shadow-sm transition-colors hover:bg-muted/60 sm:flex"
                ><Copy className="h-3.5 w-3.5" />Copy Link</span>}
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted-foreground" aria-hidden>
                  <MoreVertical className="h-5 w-5" />
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* File actions — bottom sheet */}
      <Sheet open={!!active} onOpenChange={(o) => { if (!o) { setActive(null); setRenaming(false); setPickingExpiry(false); setShowingDetails(false); } }}>
        <SheetContent side="bottom" className={`${app ? "" : "account-web"} rounded-t-3xl px-2 pb-8 pt-3`}>
          {active && (
            <>
              <SheetHeader className="px-4 pb-2">
                <div className="flex items-center gap-3">
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${typeStyles[active.file_type] ?? typeStyles["other"]}`}>
                    {(() => { const I = icons[active.file_type as keyof typeof icons] ?? FileText; return <I className="h-5 w-5" />; })()}
                  </span>
                  <div className="min-w-0">
                    <SheetTitle className="truncate text-left text-sm">{active.name}</SheetTitle>
                    <p className="text-xs text-muted-foreground">{active.storage_path ? `${formatSize(active.size)} · ` : ""}{formatFileDate(active.created_at)}</p>
                  </div>
                </div>
              </SheetHeader>
              {showingDetails ? (
                <div className="mt-1 px-4 pb-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">File details</p>
                  <div className="mt-3 divide-y rounded-2xl border">
                    <div className="flex items-center justify-between gap-4 px-4 py-3">
                      <span className="text-sm text-muted-foreground">Name</span>
                      <span className="max-w-[60%] truncate text-sm font-medium">{active.name}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4 px-4 py-3">
                      <span className="text-sm text-muted-foreground">Type</span>
                      <span className="text-sm font-medium capitalize">{active.file_type}</span>
                    </div>
                    {active.storage_path && (
                      <div className="flex items-center justify-between gap-4 px-4 py-3">
                        <span className="text-sm text-muted-foreground">Size</span>
                        <span className="text-sm font-medium">{formatSize(active.size)}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-4 px-4 py-3">
                      <span className="text-sm text-muted-foreground">Uploaded</span>
                      <span className="text-sm font-medium">{formatFileDate(active.created_at)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4 px-4 py-3">
                      <span className="text-sm text-muted-foreground">Source</span>
                      <span className="text-sm font-medium capitalize">{active.storage_path ? "Uploaded file" : "Converted link"}</span>
                    </div>
                  </div>
                  <Button variant="outline" className="mt-3 w-full rounded-xl" onClick={() => setShowingDetails(false)}>Back</Button>
                </div>
              ) : pickingExpiry ? (
                <div className="mt-1 px-4 pb-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">How long should the link work?</p>
                  <div className="mt-2 space-y-1">
                    {EXPIRY_OPTIONS.map((o) => (
                      <button
                        key={o.label}
                        type="button"
                        disabled={makingLink}
                        onClick={() => generateLink(active, o.hours, o.label)}
                        className="flex w-full items-center gap-4 rounded-xl px-4 py-3 text-left text-[15px] font-medium transition-colors hover:bg-muted/60 active:bg-muted disabled:opacity-50"
                      >
                        <Clock className="h-5 w-5 text-muted-foreground" /> {o.label}
                      </button>
                    ))}
                  </div>
                  <Button variant="outline" className="mt-3 w-full rounded-xl" onClick={() => setPickingExpiry(false)} disabled={makingLink}>Back</Button>
                </div>
              ) : renaming ? (
                <div className="mt-1 px-4 pb-2">
                  <label htmlFor="rename-input" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">New name</label>
                  <input
                    id="rename-input"
                    autoFocus
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") rename(active); }}
                    maxLength={120}
                    className="mt-2 w-full rounded-xl border bg-background px-4 py-3 text-[15px] outline-none focus:ring-2 focus:ring-ring"
                  />
                  <div className="mt-3 flex gap-2">
                    <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setRenaming(false)} disabled={savingName}>Cancel</Button>
                    <Button className="flex-1 rounded-xl" onClick={() => rename(active)} disabled={savingName || !newName.trim()}>{savingName ? "Saving…" : "Save"}</Button>
                  </div>
                </div>
              ) : (
              <div className="mt-1">
                <button type="button" onClick={() => setShowingDetails(true)} className="flex w-full items-center gap-4 rounded-xl px-4 py-3.5 text-left text-[15px] font-medium transition-colors hover:bg-muted/60 active:bg-muted">
                  <Info className="h-5 w-5 text-muted-foreground" /> Details
                </button>
                <button type="button" onClick={() => { setNewName(active.name); setRenaming(true); }} className="flex w-full items-center gap-4 rounded-xl px-4 py-3.5 text-left text-[15px] font-medium transition-colors hover:bg-muted/60 active:bg-muted">
                  <Pencil className="h-5 w-5 text-muted-foreground" /> Rename
                </button>
                <button type="button" onClick={() => setPickingExpiry(true)} className="flex w-full items-center gap-4 rounded-xl px-4 py-3.5 text-left text-[15px] font-medium transition-colors hover:bg-muted/60 active:bg-muted">
                  <Share2 className="h-5 w-5 text-muted-foreground" /> Share
                </button>
                <button type="button" onClick={() => copyLink(active)} className="flex w-full items-center gap-4 rounded-xl px-4 py-3.5 text-left text-[15px] font-medium transition-colors hover:bg-muted/60 active:bg-muted">
                  <Copy className="h-5 w-5 text-muted-foreground" /> Copy link
                </button>
                <button type="button" onClick={() => remove(active)} className="flex w-full items-center gap-4 rounded-xl px-4 py-3.5 text-left text-[15px] font-medium text-destructive transition-colors hover:bg-destructive/10 active:bg-destructive/15">
                  <Trash2 className="h-5 w-5" /> Move to Trash
                </button>
              </div>
              )}
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
