import { pageHead, site } from "@/lib/site";
import { currentUserId } from "@/lib/session";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { UploadCloud, Send, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { fileKind } from "@/lib/format";
import { UNSUPPORTED_UPLOAD } from "@/lib/content-safety";

export const Route = createFileRoute("/_authenticated/upload")({
  head: () => pageHead("Upload", "Upload files or convert Tanyora share links.", undefined, true),
  component: UploadPage,
});

function UploadPage() {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState<{ name: string; pct: number } | null>(null);
  const [copyUrl, setCopyUrl] = useState("");
  const [converting, setConverting] = useState(false);

  async function onFiles(list: FileList | null) {
    if (!list?.length) return;
    const uid = await currentUserId();
    if (!uid) return;
    for (const f of Array.from(list)) {
      if (UNSUPPORTED_UPLOAD.test(f.name)) { toast.error("This file type is blocked for safety"); continue; }
      if (f.size > 1024 ** 4) { toast.error("File too large", { description: `${f.name} is over the 1 TB limit` }); continue; }
      setUploading({ name: f.name, pct: 8 });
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
      else toast.success(`${f.name} uploaded`, { description: "Sharing starts after a complete safety check." });
    }
    setUploading(null);
    if (input.current) input.current.value = "";
    qc.invalidateQueries({ queryKey: ["files"] });
  }

  async function copyFile(e: React.FormEvent) {
    e.preventDefault();
    const match = copyUrl.trim().match(/\/s\/([A-Za-z0-9_-]+)/);
    const slug = match?.[1];
    if (!slug) { toast.error("Enter a valid Tanyora share URL", { description: `Example: ${site.shareUrl}/s/abc123` }); return; }
    setConverting(true);
    const { data: res, error } = await supabase.rpc("convert_shared_file", { _slug: slug });
    setConverting(false);
    if (error) { toast.error("Could not copy file", { description: error.message }); return; }
    const result = res as { ok?: boolean; error?: string } | null;
    if (!result?.ok) {
      const code = result?.error;
      if (code === "own_file") toast.error("This is already your own file");
      else if (code === "already_converted") toast.error("Already in your files");
      else if (code === "blocked") toast.error("Your account is currently restricted");
      else toast.error("Link not found or expired");
      return;
    }
    setCopyUrl("");
    qc.invalidateQueries({ queryKey: ["files"] });
    toast.success("File copied to your library");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Upload</h1>
        <p className="mt-1 text-sm text-muted-foreground">Upload your files here.</p>
      </div>

      <section className="account-card p-6">
        <h2 className="text-base font-semibold">Upload With Telegram Bot</h2>
        <p className="mt-1 text-sm text-muted-foreground">You can also upload files directly using our Telegram bot for faster sharing on mobile.</p>
        <Button asChild className="mt-4 h-10 gap-2 rounded-xl px-4">
          <a href="https://t.me/tanyora_videouploder_bot" target="_blank" rel="noopener noreferrer">
            <Send className="h-4 w-4" />Open @tanyora_videouploder_bot
          </a>
        </Button>
      </section>

      <section className="account-card p-6">
        <h2 className="text-base font-semibold">Quick Upload</h2>
        <input
          ref={input}
          type="file"
          accept="video/*,audio/*,image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"
          multiple
          className="hidden"
          onChange={(e) => onFiles(e.target.files)}
        />
        <div
          role="button"
          tabIndex={0}
          onClick={() => !uploading && input.current?.click()}
          onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !uploading) input.current?.click(); }}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); if (!uploading) void onFiles(e.dataTransfer.files); }}
          className={`mt-4 flex min-h-64 flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors ${dragging ? "border-primary bg-accent/50" : "border-border bg-muted/20 hover:border-primary/50"}`}
        >
          <span className="grid h-14 w-14 place-items-center rounded-full bg-accent text-primary">
            <UploadCloud className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="mt-4 text-sm font-semibold">Drag and drop your file here</p>
          <p className="mt-1 text-xs text-muted-foreground">or click to browse files · sharing starts after safety check</p>
          <Button type="button" disabled={!!uploading} className="mt-5 h-10 rounded-xl px-6" onClick={(e) => { e.stopPropagation(); input.current?.click(); }}>
            {uploading ? <><Loader2 className="h-4 w-4 animate-spin" />Uploading...</> : "Select File"}
          </Button>
          {uploading && (
            <div role="status" aria-live="polite" className="mt-5 w-full max-w-md text-left">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-medium">{uploading.name}</span>
                <span className="shrink-0 tabular-nums text-muted-foreground">{uploading.pct >= 100 ? "Finishing" : `${Math.round(uploading.pct)}%`}</span>
              </div>
              <Progress value={uploading.pct} className="mt-1.5 h-1.5" />
            </div>
          )}
        </div>
      </section>

      <section className="account-card p-6">
        <h2 className="text-base font-semibold">Copy Files (Tanyora to Tanyora)</h2>
        <form onSubmit={copyFile} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Input
            aria-label="Tanyora file URL"
            value={copyUrl}
            onChange={(e) => setCopyUrl(e.target.value)}
            placeholder="Enter the file URL (e.g. https://tanyora.com/s/...)"
            className="h-11 flex-1 rounded-xl"
          />
          <Button type="submit" disabled={converting || !copyUrl.trim()} className="h-11 shrink-0 rounded-xl px-6">
            {converting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit"}
          </Button>
        </form>
      </section>
    </div>
  );
}