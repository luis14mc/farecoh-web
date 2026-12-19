import { useState } from "react";
import { Plus, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { MediaItem, Project } from "@/services/projects/repository";
import { api, errorText } from "./api";
import { MarkdownEditor } from "./MarkdownEditor";
import { Field, inputClass, MediaPicker, SectionLabel, textareaClass, Toggle, useFlash } from "./shared";

export function ProjectTab({ project, setProject, media, setMedia }: {
  project: Project; setProject: (p: Project) => void; media: MediaItem[]; setMedia: (u: (p: MediaItem[]) => MediaItem[]) => void;
}) {
  const [draft, setDraft] = useState(project);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const flash = useFlash();
  const set = <K extends keyof Project>(key: K, value: Project[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const dirty = JSON.stringify(draft) !== JSON.stringify(project);

  async function save() {
    setSaving(true);
    setError("");
    try {
      const saved = await api<Project>(project.id, "", { method: "PATCH", body: draft });
      setProject(saved);
      setDraft(saved);
      flash.ok("Proyecto actualizado.");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {flash.node}
      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800">{error}</div>}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <Card className="shadow-none"><CardContent className="grid gap-4 p-5">
          <Field label="Nombre del proyecto *"><input className={inputClass} value={draft.title} onChange={(e) => set("title", e.target.value)} /></Field>
          <Field label="Lema"><input className={inputClass} value={draft.tagline ?? ""} onChange={(e) => set("tagline", e.target.value || null)} /></Field>
          <Field label="Descripción breve" hint="Portada del proyecto y vista previa en redes."><textarea rows={3} className={textareaClass} value={draft.summary ?? ""} onChange={(e) => set("summary", e.target.value || null)} /></Field>
          <Field label="Sobre el proyecto" hint="Propósito, acceso a la cultura, comunidades, colaboración interinstitucional.">
            <MarkdownEditor value={draft.body_md ?? ""} onChange={(v) => set("body_md", v)} images={media.filter((m) => m.kind === "photo")} rows={14} />
          </Field>
          <div className="border-t pt-4">
            <SectionLabel>Versión en inglés</SectionLabel>
            <p className="mt-1 text-xs text-muted-foreground">Se muestra en farecoh.org/en. Si dejas un campo vacío, se usa el texto en español.</p>
          </div>
          <Field label="Nombre del proyecto en inglés"><input lang="en" className={inputClass} value={draft.title_en ?? ""} onChange={(e) => set("title_en", e.target.value || null)} /></Field>
          <Field label="Lema en inglés"><input lang="en" className={inputClass} value={draft.tagline_en ?? ""} onChange={(e) => set("tagline_en", e.target.value || null)} /></Field>
          <Field label="Descripción breve en inglés"><textarea lang="en" rows={3} className={textareaClass} value={draft.summary_en ?? ""} onChange={(e) => set("summary_en", e.target.value || null)} /></Field>
          <Field label="Región en inglés"><input lang="en" className={inputClass} value={draft.region_en ?? ""} onChange={(e) => set("region_en", e.target.value || null)} /></Field>
          <Field label="Sobre el proyecto en inglés">
            <MarkdownEditor value={draft.body_md_en ?? ""} onChange={(v) => set("body_md_en", v || null)} images={media.filter((m) => m.kind === "photo")} rows={10} />
          </Field>
        </CardContent></Card>

        <div className="space-y-4">
          <Card className="shadow-none"><CardContent className="grid gap-4 p-5">
            <SectionLabel>Datos generales</SectionLabel>
            <MediaPicker projectId={project.id} label="Imagen principal" value={draft.cover_media_id} media={media}
              onChange={(id) => set("cover_media_id", id)} onMediaAdded={(items) => setMedia((p) => [...p, ...items])} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Inicio"><input type="date" className={inputClass} value={draft.period_start ?? ""} onChange={(e) => set("period_start", e.target.value || null)} /></Field>
              <Field label="Cierre"><input type="date" className={inputClass} value={draft.period_end ?? ""} onChange={(e) => set("period_end", e.target.value || null)} /></Field>
            </div>
            <Field label="Región"><input className={inputClass} value={draft.region ?? ""} onChange={(e) => set("region", e.target.value || null)} /></Field>
            <Field label="Alcance previsto" hint="Es una meta, no un resultado."><input className={inputClass} value={draft.planned_scope ?? ""} onChange={(e) => set("planned_scope", e.target.value || null)} /></Field>
            <Toggle checked={draft.status === "published"} onChange={(v) => set("status", v ? "published" : "draft")} label="Proyecto publicado" />
            <Toggle checked={draft.featured} onChange={(v) => set("featured", v)} label="Destacado" hint="Aparece primero en /proyectos." />
          </CardContent></Card>

          <Card className="shadow-none"><CardContent className="grid gap-3 p-5">
            <SectionLabel>Instituciones y logotipos</SectionLabel>
            <p className="text-[11px] text-muted-foreground">Usa únicamente los logotipos oficiales (PNG con fondo transparente, idealmente).</p>
            {draft.partners.map((partner, index) => (
              <div key={index} className="grid gap-2 rounded-md border p-3">
                <div className="flex gap-2">
                  <input className={inputClass} value={partner.name} placeholder="Nombre"
                    onChange={(e) => set("partners", draft.partners.map((p, i) => (i === index ? { ...p, name: e.target.value } : p)))} />
                  <Button type="button" size="icon" variant="ghost" aria-label="Quitar institución"
                    onClick={() => set("partners", draft.partners.filter((_, i) => i !== index))}><X /></Button>
                </div>
                <MediaPicker projectId={project.id} kind="logo" label="Logo" aspect="aspect-[3/2]" value={partner.media_id} media={media}
                  onChange={(id) => set("partners", draft.partners.map((p, i) => (i === index ? { ...p, media_id: id } : p)))}
                  onMediaAdded={(items) => setMedia((p) => [...p, ...items])} />
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" className="justify-self-start" disabled={draft.partners.length >= 12}
              onClick={() => set("partners", [...draft.partners, { name: "", media_id: null, url: null }])}><Plus /> Agregar institución</Button>
          </CardContent></Card>

          <Button className="w-full" disabled={!dirty || saving} onClick={() => void save()}><Save /> {saving ? "Guardando…" : "Guardar cambios"}</Button>
        </div>
      </div>
    </div>
  );
}
