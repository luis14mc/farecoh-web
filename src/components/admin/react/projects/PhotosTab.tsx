import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Activity, MediaItem, Municipality, Post, Project } from "@/services/projects/repository";
import { api } from "./api";
import { ConfirmDelete, ImageUploader, inputClass, mediaSrc, useFlash } from "./shared";

const KIND_LABEL: Record<string, string> = { photo: "Foto", logo: "Logo", invitation: "Invitación", cover: "Portada" };

export function PhotosTab({ project, media, setMedia, municipalities, activities, posts }: {
  project: Project; media: MediaItem[]; setMedia: (u: (p: MediaItem[]) => MediaItem[]) => void;
  municipalities: Municipality[]; activities: Activity[]; posts: Post[];
}) {
  const flash = useFlash();
  const [municipality, setMunicipality] = useState("");
  const [kind, setKind] = useState("");
  const visible = useMemo(
    () => media.filter((m) => (!municipality || m.municipality_id === municipality) && (!kind || m.kind === kind)).slice().reverse(),
    [media, municipality, kind],
  );
  const muniName = (id: string | null) => municipalities.find((m) => m.id === id)?.name;
  const postTitle = (id: string | null) => posts.find((p) => p.id === id)?.title;

  async function update(item: MediaItem, patch: Partial<MediaItem>) {
    try {
      const saved = await api<MediaItem>(project.id, `media/${item.id}`, { method: "PATCH", body: { ...item, ...patch } });
      setMedia((prev) => prev.map((m) => (m.id === saved.id ? saved : m)));
    } catch (e) {
      flash.fail(e);
    }
  }

  return (
    <div className="space-y-4">
      {flash.node}
      <div className="grid gap-3 rounded-lg border p-4">
        <p className="text-sm font-medium">Subir fotos de cobertura</p>
        <select className={`${inputClass} max-w-xs`} value={municipality} onChange={(e) => setMunicipality(e.target.value)} aria-label="Municipio de las fotos">
          <option value="">Municipio (opcional)</option>
          {municipalities.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <ImageUploader projectId={project.id} extra={{ municipality_id: municipality || null,
          activity_id: activities.find((a) => a.municipality_id === municipality && a.status === "done")?.id ?? null }}
          onUploaded={(items) => { setMedia((p) => [...p, ...items]); flash.ok(`${items.length} fotos subidas.`); }} />
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">{visible.length} imágenes</span>
        <select className={`${inputClass} h-8 w-40 text-xs`} value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Tipo">
          <option value="">Todos los tipos</option>
          {Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        {municipality && <Button size="sm" variant="ghost" onClick={() => setMunicipality("")}>Ver todos los municipios</Button>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((item) => (
          <figure key={item.id} className="overflow-hidden rounded-lg border bg-card">
            <a href={mediaSrc(item.id, false)} target="_blank" rel="noreferrer" className="block aspect-[4/3] bg-muted">
              <img src={mediaSrc(item.id)} alt={item.caption ?? ""} className="h-full w-full object-cover" loading="lazy" />
            </a>
            <figcaption className="grid gap-1.5 p-3 text-xs">
              <p className="text-muted-foreground">
                {KIND_LABEL[item.kind]}{muniName(item.municipality_id) ? ` · ${muniName(item.municipality_id)}` : ""}
                {postTitle(item.post_id) ? ` · ${postTitle(item.post_id)}` : ""} · {item.width}×{item.height}
              </p>
              <input className={`${inputClass} h-8 text-xs`} placeholder="Descripción" defaultValue={item.caption ?? ""}
                onBlur={(e) => e.target.value !== (item.caption ?? "") && void update(item, { caption: e.target.value || null })} />
              <input lang="en" className={`${inputClass} h-8 text-xs`} placeholder="Descripción en inglés" defaultValue={item.caption_en ?? ""}
                onBlur={(e) => e.target.value !== (item.caption_en ?? "") && void update(item, { caption_en: e.target.value || null })} />
              <div className="flex gap-1.5">
                <input className={`${inputClass} h-8 text-xs`} placeholder="Crédito" defaultValue={item.credit ?? ""}
                  onBlur={(e) => e.target.value !== (item.credit ?? "") && void update(item, { credit: e.target.value || null })} />
                <ConfirmDelete label="imagen" onConfirm={async () => {
                  try { await api(project.id, `media/${item.id}`, { method: "DELETE" }); setMedia((p) => p.filter((m) => m.id !== item.id)); }
                  catch (e) { flash.fail(e); }
                }} />
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
