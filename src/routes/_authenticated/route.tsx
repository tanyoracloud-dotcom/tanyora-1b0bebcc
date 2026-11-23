import { createFileRoute, redirect, Outlet, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useInstalledApp, WEB_ONLY_PATHS } from "@/lib/app-mode";
import { currentUserId } from "@/lib/session";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LayoutGrid, Home, FolderOpen, Wallet, Users, User, LogOut, Shield, Loader2, Menu, Plus, UploadCloud, Video, Music, FileText, Image as ImageIcon, Share2, Settings, Bot, Link2, Headphones, Send, ChevronDown, Ban } from "lucide-react";
import { useIsAdmin } from "./admin";
import { Brand } from "@/components/Brand";
import logo from "@/assets/tanyora-logo.jpg";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { money } from "@/lib/format";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const userId = await currentUserId();
    if (!userId) throw redirect({ to: "/auth" });
    return { userId };
  },
  component: Shell,
});
const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { to: "/content", label: "My Files", icon: FolderOpen },
  { to: "/upload", label: "Upload", icon: UploadCloud },
  { to: "/earnings", label: "Withdraw", icon: Wallet },
  { to: "/profile", label: "Settings", icon: Settings },
  { to: "/bot-info", label: "Bot API", icon: Bot },
  { to: "/referrals", label: "Referrals", icon: Link2 },
  { to: "/support", label: "Support", icon: Headphones },
] as const;
// Inside the installed app, earnings features are replaced by Shared files.
const appNav = [
  { to: "/dashboard", label: "Home", icon: Home },
  { to: "/content", label: "My Files", icon: FolderOpen },
  { to: "/shared", label: "Shared", icon: Share2 },
  { to: "/profile", label: "Profile", icon: User },
] as const;
export function useProfile() {
  const { userId } = Route.useRouteContext();
  return useQuery({ queryKey: ["profile", userId], staleTime: 15_000, refetchOnWindowFocus: true, queryFn: async () => {
    const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).single();
    if (error) throw error;
    return data;
  } });
}
function Shell() {
  const { data: p, isLoading: profileLoading } = useProfile();
  const { data: isAdmin } = useIsAdmin();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const pathname = useRouterState({ select: s => s.location.pathname });
  const [leaving, setLeaving] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [upload, setUpload] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const app = useInstalledApp();
  const items = app ? appNav : nav;
  useEffect(() => { if (app && WEB_ONLY_PATHS.includes(pathname)) navigate({ to: "/dashboard", replace: true }); }, [app, pathname, navigate]);
  useEffect(() => { setUserMenu(false); }, [pathname]);
  async function signOut() {
    setLeaving(true);
    await qc.cancelQueries(); qc.clear();
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) { setLeaving(false); return; }
    navigate({ to: "/auth", replace: true });
  }
  if (!p && profileLoading) {
    return (
      <div className={`app-shell app-bg grid min-h-dvh place-items-center ${app ? "" : "account-web"}`}>
        <Loader2 className="h-7 w-7 animate-spin text-primary" aria-label="Loading account" />
      </div>
    );
  }
  if (p?.blocked) {
    const reason = p.block_reason?.trim() || "Violation of Tanyora Terms of Service.";
    return (
      <div className={`app-shell app-bg flex min-h-dvh flex-col items-center justify-center px-4 py-10 ${app ? "" : "account-web"}`}>
        <div className="w-full max-w-md rounded-2xl border bg-card p-7 text-center shadow-sm">
          <div className="mb-5 flex justify-center"><Brand /></div>
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-destructive/12 text-destructive">
            <Ban className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">Account Blocked</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your account{p.email ? ` (${p.email})` : ""} has been suspended by an administrator and cannot access Tanyora.
          </p>
          <div className="mt-5 rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-left">
            <p className="text-xs font-bold uppercase tracking-wider text-destructive">Reason</p>
            <p className="mt-1.5 whitespace-pre-wrap text-sm font-medium text-foreground">{reason}</p>
          </div>
          <div className="mt-6 flex flex-col gap-2.5">
            <Button type="button" variant="destructive" className="h-11 w-full rounded-full font-bold" onClick={signOut} disabled={leaving}>
              {leaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
              Log out
            </Button>
            <Button asChild variant="outline" className="h-10 w-full rounded-full font-semibold">
              <Link to="/contact">Contact Support</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }
  const title = pathname === "/content/convert" ? "Convert Link" : [...nav, ...appNav].find(n => n.to === pathname)?.label ?? "Admin";
  const row = "account-nav-row group relative flex h-12 w-full items-center gap-3 rounded-xl px-2 text-[15px] font-medium text-foreground/85 outline-none transition-colors active:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)]:hover:bg-accent/50";
  const active = "data-[status=active]:bg-primary/10 data-[status=active]:font-semibold data-[status=active]:text-primary";
  const tile = "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground transition-colors group-data-[status=active]:bg-primary group-data-[status=active]:text-primary-foreground";
  const initial = p?.display_name?.[0]?.toUpperCase() ?? p?.email?.[0]?.toUpperCase() ?? "T";
  const balance = Number(p?.balance ?? 0);
  const menu = <nav className="flex flex-1 flex-col p-3" aria-label="Account navigation">
    {app && <p className="px-3 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Menu</p>}
    <div className="space-y-1">
      {items.map(n => app
        ? <Link key={n.to} to={n.to} activeOptions={{ includeSearch: false, exact: n.to === "/content" }} onClick={() => setDrawer(false)} className={`${row} ${active}`}><span className={tile}><n.icon className="h-[18px] w-[18px]" strokeWidth={2.2} /></span>{n.label}</Link>
        : <Link key={n.to} to={n.to} activeOptions={{ includeSearch: false }} onClick={() => setDrawer(false)} className={`${row} gap-3 px-3.5 ${active}`}><n.icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />{n.label}</Link>)}
      {!app && isAdmin && <Link to="/admin" onClick={() => setDrawer(false)} className={`${row} gap-3 px-3.5 ${active}`}><Shield className="h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />Admin</Link>}
    </div>
    {app && isAdmin && <>
      <p className="px-3 pb-1.5 pt-4 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Tools</p>
      <div className="space-y-1">
        <Link to="/admin" onClick={() => setDrawer(false)} className={`${row} ${active}`}><span className={tile}><Shield className="h-[18px] w-[18px]" strokeWidth={2.2} /></span>Admin</Link>
      </div>
    </>}
    {app ? (
      <div className="mt-auto border-t pt-3"><Button variant="ghost" type="button" className={`${row} justify-start text-destructive`} onClick={signOut} disabled={leaving}><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">{leaving ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : <LogOut className="h-[18px] w-[18px]" strokeWidth={2.2} />}</span>Log out</Button></div>
    ) : (
      <div className="account-follow-card mt-auto p-4">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><Send className="h-4 w-4" aria-hidden="true" /></span>
          <span className="text-sm font-semibold text-foreground">Follow Us</span>
        </div>
        <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">Join our Telegram channel for latest updates and announcements.</p>
        <Button asChild size="sm" className="mt-3.5 h-9 w-full gap-1.5 rounded-xl font-medium">
          <Link to="/channels" onClick={() => setDrawer(false)}><Send className="h-3.5 w-3.5" />Join Channel</Link>
        </Button>
      </div>
    )}
  </nav>;
  return <div className={`app-shell app-bg flex min-h-dvh ${app ? "" : "account-web"}`}>
    <aside className="account-sidebar sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r bg-card lg:flex">
      <div className="px-5 py-5"><Link to="/dashboard"><Brand /></Link></div>
      {menu}
    </aside>
    <div className="min-w-0 flex-1">
      <header className={`app-topbar ${app ? "lg:hidden" : "account-header"} relative sticky top-0 z-30 flex h-16 items-center border-b bg-card px-4`}>
        <Button size="icon" variant="ghost" className="h-11 w-11 lg:hidden" aria-label="Open menu" onClick={() => setDrawer(true)}><Menu className="h-6 w-6" /></Button>
        {app ? (
          <span className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-lg font-bold">{pathname === "/dashboard" ? "Tanyora" : title}</span>
        ) : (
          <>
            <div className="account-header-brand lg:hidden"><Link to="/dashboard"><Brand /></Link></div>
            <div className="ml-auto flex items-center gap-3">
              <Link to="/earnings" className="inline-flex h-9 items-center gap-2 rounded-full bg-accent px-3.5 text-sm font-semibold tabular-nums text-primary transition-opacity hover:opacity-90">
                <Wallet className="h-4 w-4" aria-hidden="true" />
                {money(balance)}
              </Link>
              <div className="relative">
                <button
                  type="button"
                  aria-label="Account menu"
                  aria-expanded={userMenu}
                  onClick={() => setUserMenu((v) => !v)}
                  className="flex items-center gap-1.5 rounded-full py-1 pl-1 pr-1.5 transition-colors hover:bg-muted"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{initial}</span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </button>
                {userMenu && (
                  <div className="absolute right-0 top-12 z-50 w-56 rounded-2xl border bg-card p-1.5 shadow-lg">
                    <div className="border-b px-3 py-2.5">
                      <p className="truncate text-sm font-semibold">{p?.display_name ?? "Your account"}</p>
                      <p className="truncate text-xs text-muted-foreground">{p?.email}</p>
                    </div>
                    <div className="py-1">
                      <Link to="/profile" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-foreground hover:bg-accent hover:text-primary"><Settings className="h-4 w-4" />Settings</Link>
                      <Link to="/earnings" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-foreground hover:bg-accent hover:text-primary"><Wallet className="h-4 w-4" />Withdraw</Link>
                      {isAdmin && <Link to="/admin" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-foreground hover:bg-accent hover:text-primary"><Shield className="h-4 w-4" />Admin</Link>}
                    </div>
                    <div className="border-t pt-1">
                      <button type="button" onClick={signOut} disabled={leaving} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-destructive hover:bg-destructive/10">
                        {leaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}Log out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </header>
      <main id="account-main" className="app-main mx-auto max-w-6xl px-5 pb-32 pt-3 md:px-8 lg:px-10 lg:py-8"><Outlet /></main>
      {app && <nav aria-label="Bottom navigation" className="app-bottom fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 items-center border-t bg-card px-3 pt-2 lg:hidden">
        {appNav.map((n, i) => <Link key={n.to} to={n.to} style={{ gridColumnStart: i < 2 ? i + 1 : i + 2, gridRowStart: 1 }} className="flex h-14 w-full select-none flex-col items-center justify-center gap-1 rounded-xl text-muted-foreground transition-colors duration-150 [-webkit-tap-highlight-color:transparent] data-[status=active]:text-primary"><n.icon className="h-6 w-6 shrink-0" strokeWidth={2} aria-hidden="true" /><span className="text-[11px] font-medium leading-none">{n.label}</span></Link>)}
        <Button type="button" size="icon" aria-label="Add files" onClick={() => setUpload(true)} className="absolute -top-2 left-1/2 h-14 w-14 -translate-x-1/2 rounded-full shadow-none active:bg-primary/90 [&_svg]:size-7"><Plus strokeWidth={2} aria-hidden="true" /></Button>
      </nav>}
    </div>
    <Sheet open={drawer} onOpenChange={setDrawer}><SheetContent side="left" onOpenAutoFocus={(e) => e.preventDefault()} className={`${app ? "" : "account-web account-drawer"} flex w-[72vw] max-w-[280px] flex-col overflow-y-auto p-0 [&>button:first-of-type]:hidden`}><div className="flex shrink-0 items-center gap-2.5 border-b border-primary/20 bg-primary/10 px-3.5 py-3.5"><img src={logo} alt="" width={32} height={32} className="h-8 w-8 shrink-0 rounded-lg object-cover ring-1 ring-primary/20" decoding="async" /><div className="min-w-0"><SheetTitle className="truncate text-[15px] font-semibold leading-tight text-primary">{p?.display_name ?? "Tanyora"}</SheetTitle><SheetDescription className="truncate text-[11px] leading-tight text-primary/70">{p?.email}</SheetDescription></div></div>{menu}</SheetContent></Sheet>
    <Sheet open={upload} onOpenChange={setUpload}><SheetContent side="bottom" className="mx-auto max-w-lg rounded-t-3xl border-0 px-5 pb-8 pt-3">
      <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-muted" />
      <SheetTitle className="text-lg font-bold">Add to your files</SheetTitle>
      <SheetDescription className="text-sm">Choose what you want to upload · up to 1 TB per file</SheetDescription>
      <div className="mt-5 grid grid-cols-2 gap-3">
        {([{ label: "Videos", hint: "MP4, MOV, MKV", kind: "video", icon: Video }, { label: "Images", hint: "JPG, PNG, WEBP", kind: "image", icon: ImageIcon }, { label: "Audio", hint: "MP3, WAV, M4A", kind: "audio", icon: Music }, { label: "Documents", hint: "PDF, DOC, ZIP", kind: "document", icon: FileText }] as const).map(item =>
          <button key={item.kind} type="button" onClick={() => { setUpload(false); navigate({ to: "/content", search: { upload: item.kind } }); }} className="flex flex-col items-start gap-3 rounded-2xl bg-accent/50 p-4 text-left transition-colors active:bg-accent">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-primary-foreground"><item.icon className="h-5 w-5" /></span>
            <span><span className="block text-[15px] font-semibold">{item.label}</span><span className="block text-xs text-muted-foreground">{item.hint}</span></span>
          </button>)}
      </div>
    </SheetContent></Sheet>
  </div>;
}
