import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useState } from "react";
import { Copy, Eye, EyeOff, UploadCloud, Link2, RefreshCw, UserRound, Check, Clock, Send, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/site";
import { readTelegramKey } from "@/lib/telegram-account";

const accountOptions = queryOptions({ queryKey: ["telegram-account-api"], queryFn: async () => {
  const [key, connection] = await Promise.all([readTelegramKey(), supabase.from("telegram_accounts").select("connected_at").maybeSingle()]);
  if (connection.error) throw connection.error;
  return { key, connected: Boolean(connection.data) };
}});

export const Route = createFileRoute("/_authenticated/bot-info")({
  head: () => pageHead("Bot API", "Manage your API key and connect official Tanyora Telegram bots.", undefined, true),
  loader: ({ context }) => context.queryClient.ensureQueryData(accountOptions),
  component: BotInfo,
});

const botCards = [
  {
    title: "Tanyora Upload Bot",
    handle: "tanyora_videouploder_bot",
    icon: UploadCloud,
    cta: "Open Telegram Bot",
    enabled: true,
    items: [
      "Upload videos directly from Telegram",
      "Live progress status & instant share links",
      "Files sync to your website & Android library",
      "Connect once with your permanent API key",
    ],
  },
  {
    title: "Tanyora Link Converter",
    handle: "tanyora_linkconverter_bot",
    icon: Link2,
    cta: "Open Link Bot",
    enabled: true,
    items: [
      "Convert Tanyora share links into your own",
      "95% view earnings share on converted links",
      "Works directly inside your Telegram chat",
      "Uses the same account API key",
    ],
  },
  {
    title: "Tanyora TeraBox Converter",
    handle: "tb_to_tanyora_linkconverter_bot",
    icon: RefreshCw,
    cta: "Open TeraBox Bot",
    enabled: true,
    items: [
      "Convert HTTPS TeraBox video links to Tanyora links",
      "Supports videos up to 100 MB with safety scans",
      "Live download & upload progress with copy/share buttons",
      "Connect once with your permanent API key",
    ],
  },
  {
    title: "Tanyora Profile Bot",
    handle: "tanyora_profileinfo_bot",
    icon: UserRound,
    cta: "Open Profile Bot",
    enabled: true,
    items: [
      "Check files, views and referral stats",
      "Quick account overview anytime",
      "Disk converter coming soon",
      "Secure login using your API key",
    ],
  },
] as const;

function BotInfo() {
  const { data } = useSuspenseQuery(accountOptions);
  const [revealed, setRevealed] = useState(false);

  async function copyCommand() {
    try {
      await navigator.clipboard.writeText(`/api ${data.key}`);
      toast.success("Copied /api command");
    } catch {
      toast.error("Copy unavailable");
    }
  }

  return <div className="space-y-6">
    <div>
      <h1 className="text-2xl font-bold">Bot API Management</h1>
      <p className="mt-1 text-sm text-muted-foreground">Manage your API key and review bot capabilities.</p>
    </div>

    <section className="account-card p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Primary API Key</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Use this permanent key to connect any official Tanyora bot with <code className="font-mono text-primary">/api &lt;key&gt;</code>.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-success/12 px-3 py-1 text-xs font-semibold text-success">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          {data.connected ? "Active" : "Ready"}
        </span>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <div className="flex min-w-0 flex-1 items-center rounded-xl border bg-muted/40 px-4 py-2.5">
          <code aria-label="Your API key" className="min-w-0 flex-1 truncate font-mono text-sm font-semibold tracking-wider">
            {revealed ? data.key : "•".repeat(Math.max(15, data.key.length))}
          </code>
        </div>
        <Button type="button" variant="outline" size="icon" aria-label={revealed ? "Hide API key" : "Show API key"} onClick={() => setRevealed((v) => !v)} className="h-10 w-10 rounded-full bg-card">
          {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </Button>
        <Button type="button" variant="outline" size="icon" aria-label="Copy API command" title="Copy /api command" onClick={copyCommand} className="h-10 w-10 rounded-full bg-card">
          <Copy className="h-4 w-4" />
        </Button>
      </div>
    </section>

    <div className="grid gap-5 md:grid-cols-2">
      {botCards.map((bot) => (
        <article key={bot.handle} className="account-card flex flex-col p-6">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent text-primary">
            <bot.icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="mt-5 text-base font-semibold">{bot.title}</h3>
          <ul className="mt-3.5 flex-1 space-y-2.5 text-sm text-muted-foreground">
            {bot.items.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6">
            {bot.enabled ? (
              <Button asChild className="h-10 gap-2 rounded-xl px-5">
                <a href={`https://t.me/${bot.handle}`} target="_blank" rel="noopener noreferrer">
                  <Send className="h-4 w-4" />{bot.cta}
                </a>
              </Button>
            ) : (
              <Button disabled variant="outline" className="h-10 gap-2 rounded-xl px-5">
                <Clock className="h-4 w-4" />Stay Tuned
              </Button>
            )}
          </div>
        </article>
      ))}
    </div>
  </div>;
}