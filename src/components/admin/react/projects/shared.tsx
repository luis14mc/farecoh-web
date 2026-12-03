import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ImagePlus, Loader2, Trash2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/services/projects/repository";
import { api, errorText } from "./api";

export const inputClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";
export const textareaClass =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function Field({ label, hint, error, className, children, htmlFor }: {
  label: string; hint?: ReactNode; error?: string; className?: string; children: ReactNode; htmlFor?: string;
}) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-xs font-semibold text-foreground">{label}</label>
      {children}
      {error ? <p className="text-[11px] text-red-700">{error}</p> : hint ? <p className="text-[11px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{children}</p>;
}

export function Notice({ tone, children, onClose }: { tone: "error" | "ok" | "info"; children: ReactNode; onClose?: () => void }) {
  const styles = {
    error: "border-red-200 bg-red-50 text-red-800",
    ok: "border-emerald-200 bg-emerald-50 text-emerald-800",
    info: "border-sky-200 bg-sky-50 text-sky-900",
  }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex items-start justify-between gap-3 rounded-lg border px-4 py-2.5 text-sm", styles)}>
      <div>{children}</div>
      {onClose && <button type="button" onClick={onClose} aria-label="Cerrar aviso"><X className="h-4 w-4" /></button>}
    </div>
  );
}

export function useFlash() {
  const [flash, setFlash] = useState<{ tone: "error" | "ok"; text: string } | null>(null);
  useEffect(() => {
    if (flash?.tone !== "ok") return;
    const timer = setTimeout(() => setFlash(null), 3500);
    return () => clearTimeout(timer);
  }, [flash]);
  return {
    flash,
    ok: (text: string) => setFlash({ tone: "ok", text }),
    fail: (error: unknown) => setFlash({ tone: "error", text: errorText(error) }),
    clear: () => setFlash(null),
    node: flash ? <Notice tone={flash.tone} onClose={() => setFlash(null)}>{flash.text}</Notice> : null,
  };
}

export const mediaSrc = (id: string, thumb = true) => `/media/${id}${thumb ? "?s=thumb" : ""}`;

/** Subida de imágenes: arrastrar o elegir, múltiples, con progreso por lote. */
export function ImageUploader({ projectId, kind = "photo", extra = {}, multiple = true, onUploaded, compact = false, label }: {
  projectId: string;
  kind?: MediaItem["kind"];
  extra?: Record<string, string | null | undefined>;
  multiple?: boolean;
  onUploaded: (items: MediaItem[]) => void;
  compact?: boolean;
  label?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);

  async function upload(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    setError("");
    const saved: MediaItem[] = [];
    const problems: string[] = [];
    // Lotes de 4 para no exceder el tamaño de solicitud con fotos de iPhone.
    for (let i = 0; i < files.length; i += 4) {
      const batch = files.slice(i, i + 4);
      setProgress(`Subiendo ${Math.min(i + batch.length, files.length)} de ${files.length}…`);
      const form = new FormData();
      batch.forEach((file) => form.append("files", file));
      form.append("kind", kind);
      Object.entries(extra).forEach(([key, value]) => value && form.append(key, value));
      try {
        const result = await api<{ saved: MediaItem[]; errors: Array<{ name: string; error: string }> }>(projectId, "media", { form });
        saved.push(...result.saved);
        problems.push(...result.errors.map((e) => `${e.name}: ${e.error}`));
      } catch (e) {
        problems.push(errorText(e));
      }
    }
    setBusy(false);
    setProgress("");
    if (problems.length) setError(problems.join(" · "));
    if (saved.length) onUploaded(saved);
    if (input.current) input.current.value = "";
  }

  return (
    <div className="grid gap-2">
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void upload([...e.dataTransfer.files].filter((f) => f.type.startsWith("image/") || /\.(jpe?g|png|webp|heic)$/i.test(f.name))); }}
        className={cn(
          "flex items-center gap-3 rounded-lg border-2 border-dashed px-4 text-sm transition-colors",
          compact ? "py-2.5" : "flex-col justify-center py-6 text-center",
          over ? "border-primary bg-primary/5" : "border-border",
        )}
      >
        {busy ? <Loader2 className="h-5 w-5 animate-spin text-primary" /> : <Upload className="h-5 w-5 text-muted-foreground" />}
        <div className={compact ? "flex-1" : ""}>
          <p className="font-medium">{busy ? progress : label ?? (multiple ? "Arrastra fotos aquí" : "Arrastra una imagen aquí")}</p>
          {!busy && !compact && <p className="text-xs text-muted-foreground">JPG, PNG o WebP · hasta 20 MB c/u · se optimizan y se les quita la ubicación GPS</p>}
        </div>
        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => input.current?.click()}>
          <ImagePlus /> {multiple ? "Elegir fotos" : "Elegir imagen"}
        </Button>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple={multiple} hidden
          onChange={(e) => void upload([...(e.target.files ?? [])])} />
      </div>
      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  );
}

/** Selector de una imagen existente o nueva (portada, logo, invitación, foto de agrupación). */
export function MediaPicker({ projectId, value, onChange, media, onMediaAdded, kind = "photo", label, aspect = "aspect-[4/3]" }: {
  projectId: string;
  value: string | null;
  onChange: (id: string | null) => void;
  media: MediaItem[];
  onMediaAdded: (items: MediaItem[]) => void;
  kind?: MediaItem["kind"];
  label: string;
  aspect?: string;
}) {
  const [open, setOpen] = useState(false);
  const choices = media.filter((m) => kind === "photo" || kind === "cover" ? m.kind === "photo" || m.kind === "cover" : m.kind === kind);
  return (
    <div className="grid gap-1.5">
      <span className="text-xs font-semibold">{label}</span>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => setOpen(true)}
          className={cn("relative grid w-28 shrink-0 place-items-center overflow-hidden rounded-md border bg-muted/40 text-muted-foreground hover:border-primary", aspect)}>
          {value ? <img src={mediaSrc(value)} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-5 w-5" />}
        </button>
        <div className="flex flex-col gap-1.5">
          <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>{value ? "Cambiar" : "Elegir o subir"}</Button>
          {value && <Button type="button" size="sm" variant="ghost" className="text-muted-foreground" onClick={() => onChange(null)}><X /> Quitar</Button>}
        </div>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl">
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>Sube una imagen nueva o elige una de las que ya están en el proyecto.</DialogDescription>
          <ImageUploader projectId={projectId} kind={kind} multiple={false} compact
            onUploaded={(items) => { onMediaAdded(items); onChange(items[0].id); setOpen(false); }} />
          <div className="grid max-h-[50vh] grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
            {choices.map((item) => (
              <button key={item.id} type="button" onClick={() => { onChange(item.id); setOpen(false); }}
                className={cn("relative overflow-hidden rounded-md border-2", aspect, value === item.id ? "border-primary" : "border-transparent hover:border-border")}>
                <img src={mediaSrc(item.id)} alt={item.caption ?? ""} className="h-full w-full object-cover" loading="lazy" />
                {value === item.id && <span className="absolute right-1 top-1 rounded-full bg-primary p-0.5 text-white"><Check className="h-3 w-3" /></span>}
              </button>
            ))}
            {!choices.length && <p className="col-span-full py-6 text-center text-sm text-muted-foreground">Aún no hay imágenes de este tipo.</p>}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function ConfirmDelete({ label, onConfirm, busy }: { label: string; onConfirm: () => void; busy?: boolean }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <Button type="button" size="sm" variant="ghost" className="text-muted-foreground hover:text-red-700" onClick={() => setAsking(true)} aria-label={`Eliminar ${label}`}>
        <Trash2 />
      </Button>
    );
  }
  return (
    <span className="inline-flex items-center gap-1">
      <Button type="button" size="sm" variant="destructive" disabled={busy} onClick={onConfirm}>Eliminar</Button>
      <Button type="button" size="sm" variant="ghost" onClick={() => setAsking(false)}>No</Button>
    </span>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5">
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={cn("relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors", checked ? "bg-[#005082]" : "bg-slate-300")}>
        <span className={cn("inline-block h-4 w-4 rounded-full bg-white shadow transition-transform", checked ? "translate-x-[18px]" : "translate-x-0.5")} />
      </button>
      <span className="leading-tight">
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="text-[11px] text-muted-foreground">{hint}</span>}
      </span>
    </label>
  );
}
