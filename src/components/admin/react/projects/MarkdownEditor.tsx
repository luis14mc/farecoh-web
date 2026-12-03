import { useRef, useState } from "react";
import { Bold, Eye, Heading2, ImagePlus, Italic, Link2, List, ListOrdered, Pencil, Quote } from "lucide-react";
import { cn } from "@/lib/utils";
import { renderMarkdown } from "@/services/projects/markdown";
import type { MediaItem } from "@/services/projects/repository";
import { mediaSrc, textareaClass } from "./shared";

/** Editor de texto enriquecido basado en Markdown: barra de formato, imágenes del proyecto y vista previa. */
export function MarkdownEditor({ value, onChange, images, id, rows = 16 }: {
  value: string;
  onChange: (value: string) => void;
  images: MediaItem[];
  id?: string;
  rows?: number;
}) {
  const area = useRef<HTMLTextAreaElement>(null);
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [picking, setPicking] = useState(false);

  function apply(transform: (selected: string) => { text: string; select?: [number, number] }, block = false) {
    const el = area.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end } = el;
    let before = value.slice(0, start);
    const selected = value.slice(start, end);
    const after = value.slice(end);
    if (block && before && !before.endsWith("\n\n")) before += before.endsWith("\n") ? "\n" : "\n\n";
    const result = transform(selected);
    const next = before + result.text + (block && after && !after.startsWith("\n") ? "\n\n" : "") + after;
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const [s, e] = result.select ?? [result.text.length, result.text.length];
      el.setSelectionRange(before.length + s, before.length + e);
    });
  }

  const wrap = (mark: string, placeholder: string) => () =>
    apply((sel) => {
      const inner = sel || placeholder;
      return { text: `${mark}${inner}${mark}`, select: [mark.length, mark.length + inner.length] };
    });
  const prefix = (make: (i: number) => string, placeholder: string) => () =>
    apply((sel) => {
      const lines = (sel || placeholder).split("\n");
      const text = lines.map((line, i) => `${make(i)}${line.replace(/^(#{1,3}\s|>\s?|[-*]\s|\d+\.\s)/, "")}`).join("\n");
      return { text };
    }, true);

  const tools = [
    { icon: Heading2, label: "Subtítulo", run: prefix(() => "## ", "Subtítulo") },
    { icon: Bold, label: "Negrita", run: wrap("**", "texto en negrita") },
    { icon: Italic, label: "Cursiva", run: wrap("*", "texto en cursiva") },
    { icon: List, label: "Lista", run: prefix(() => "- ", "Elemento") },
    { icon: ListOrdered, label: "Lista numerada", run: prefix((i) => `${i + 1}. `, "Elemento") },
    { icon: Quote, label: "Cita", run: prefix(() => "> ", "Cita destacada") },
    {
      icon: Link2,
      label: "Enlace",
      run: () => {
        const url = window.prompt("Dirección del enlace (https://…)", "https://");
        if (!url || !/^https?:\/\//.test(url)) return;
        apply((sel) => {
          const text = sel || "texto del enlace";
          return { text: `[${text}](${url})`, select: [1, 1 + text.length] };
        });
      },
    },
  ];

  return (
    <div className="overflow-hidden rounded-md border border-input">
      <div className="flex flex-wrap items-center gap-0.5 border-b bg-muted/40 px-1.5 py-1">
        {tools.map(({ icon: Icon, label, run }) => (
          <button key={label} type="button" title={label} aria-label={label} onClick={run} disabled={mode === "preview"}
            className="grid h-8 w-8 place-items-center rounded text-muted-foreground hover:bg-background hover:text-foreground disabled:opacity-40">
            <Icon className="h-4 w-4" />
          </button>
        ))}
        <button type="button" title="Insertar foto" aria-label="Insertar foto" onClick={() => setPicking((v) => !v)} disabled={mode === "preview" || !images.length}
          className="grid h-8 w-8 place-items-center rounded text-muted-foreground hover:bg-background hover:text-foreground disabled:opacity-40">
          <ImagePlus className="h-4 w-4" />
        </button>
        <div className="ml-auto flex rounded-md bg-background p-0.5 text-xs font-medium">
          {(["write", "preview"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)}
              className={cn("inline-flex items-center gap-1 rounded px-2.5 py-1", mode === m ? "bg-[#005082] text-white" : "text-muted-foreground")}>
              {m === "write" ? <><Pencil className="h-3 w-3" /> Escribir</> : <><Eye className="h-3 w-3" /> Vista previa</>}
            </button>
          ))}
        </div>
      </div>
      {picking && mode === "write" && (
        <div className="grid grid-cols-5 gap-1.5 border-b bg-muted/20 p-2 sm:grid-cols-8">
          {images.map((img) => (
            <button key={img.id} type="button" className="aspect-[4/3] overflow-hidden rounded border hover:border-primary"
              onClick={() => { setPicking(false); apply(() => ({ text: `![${img.caption ?? ""}](/media/${img.id})` }), true); }}>
              <img src={mediaSrc(img.id)} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
      {mode === "write" ? (
        <textarea id={id} ref={area} value={value} onChange={(e) => onChange(e.target.value)} rows={rows}
          className={cn(textareaClass, "rounded-none border-0 font-mono text-[13px] leading-relaxed shadow-none focus-visible:ring-0")}
          placeholder={"Escribe la nota aquí.\n\n## Subtítulo\n\nPárrafo con **negrita** y [enlaces](https://…)."} />
      ) : (
        <div className="pj-admin-preview min-h-[16rem] px-5 py-4" dangerouslySetInnerHTML={{ __html: renderMarkdown(value) || "<p><em>Sin contenido.</em></p>" }} />
      )}
    </div>
  );
}
