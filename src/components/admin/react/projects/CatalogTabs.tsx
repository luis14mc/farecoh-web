import { useState } from "react";
import { Plus, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Group, MediaItem, Municipality, Project } from "@/services/projects/repository";
import { api, errorText } from "./api";
import { ConfirmDelete, Field, inputClass, MediaPicker, textareaClass, Toggle, useFlash } from "./shared";

/* ─────────── Agrupaciones ─────────── */
export function GroupsTab({ project, groups, setGroups, media, setMedia, activityCount }: {
  project: Project; groups: Group[]; setGroups: (u: (p: Group[]) => Group[]) => void;
  media: MediaItem[]; setMedia: (u: (p: MediaItem[]) => MediaItem[]) => void; activityCount: (groupId: string) => number;
}) {
  const flash = useFlash();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");

  async function save(group: Partial<Group> & { name: string }, id: string | null) {
    try {
      const saved = await api<Group>(project.id, id ? `groups/${id}` : "groups", { method: id ? "PATCH" : "POST", body: group });
      setGroups((prev) => (id ? prev.map((g) => (g.id === id ? saved : g)) : [...prev, saved]));
      flash.ok("Agrupación guardada.");
      return true;
    } catch (e) {
      flash.fail(e);
      return false;
    }
  }

  return (
    <div className="space-y-4">
      {flash.node}
      <div className="grid gap-4 lg:grid-cols-2">
        {groups.map((group) => <GroupCard key={group.id} project={project} group={group} media={media} setMedia={setMedia}
          count={activityCount(group.id)} onSave={(g) => save(g, group.id)}
          onDelete={async () => {
            try { await api(project.id, `groups/${group.id}`, { method: "DELETE" }); setGroups((p) => p.filter((g) => g.id !== group.id)); }
            catch (e) { flash.fail(e); }
          }} />)}
      </div>
      {adding ? (
        <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (await save({ name, sort_order: groups.length + 1 }, null)) { setName(""); setAdding(false); } }}>
          <input autoFocus className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre de la agrupación" />
          <Button type="submit" disabled={!name.trim()}>Agregar</Button>
          <Button type="button" variant="ghost" onClick={() => setAdding(false)}>Cancelar</Button>
        </form>
      ) : (
        <Button variant="outline" onClick={() => setAdding(true)}><Plus /> Nueva agrupación</Button>
      )}
    </div>
  );
}

function GroupCard({ project, group, media, setMedia, count, onSave, onDelete }: {
  project: Project; group: Group; media: MediaItem[]; setMedia: (u: (p: MediaItem[]) => MediaItem[]) => void;
  count: number; onSave: (g: Group) => Promise<boolean>; onDelete: () => void;
}) {
  const [draft, setDraft] = useState(group);
  const dirty = JSON.stringify(draft) !== JSON.stringify(group);
  return (
    <Card className="shadow-none"><CardContent className="grid gap-3 p-4 sm:grid-cols-[auto_1fr]">
      <MediaPicker projectId={project.id} label="Fotografía" value={draft.photo_media_id} media={media}
        onChange={(id) => setDraft({ ...draft, photo_media_id: id })} onMediaAdded={(items) => setMedia((p) => [...p, ...items])} />
      <div className="grid content-start gap-3">
        <Field label="Nombre"><input className={inputClass} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
        <Field label="Descripción"><textarea rows={3} className={textareaClass} value={draft.description ?? ""} onChange={(e) => setDraft({ ...draft, description: e.target.value || null })} /></Field>
        <Field label="Nombre en inglés" hint="Vacío = se usa el español."><input lang="en" className={inputClass} value={draft.name_en ?? ""} onChange={(e) => setDraft({ ...draft, name_en: e.target.value || null })} /></Field>
        <Field label="Descripción en inglés"><textarea lang="en" rows={2} className={textareaClass} value={draft.description_en ?? ""} onChange={(e) => setDraft({ ...draft, description_en: e.target.value || null })} /></Field>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">{count} presentaciones en agenda</span>
          <div className="flex gap-1">
            {count === 0 && <ConfirmDelete label={group.name} onConfirm={onDelete} />}
            <Button size="sm" disabled={!dirty} onClick={() => void onSave(draft)}><Save /> Guardar</Button>
          </div>
        </div>
      </div>
    </CardContent></Card>
  );
}

/* ─────────── Municipios ─────────── */
export function MunicipalitiesTab({ project, municipalities, setMunicipalities, activityCount }: {
  project: Project; municipalities: Municipality[]; setMunicipalities: (u: (p: Municipality[]) => Municipality[]) => void;
  activityCount: (id: string) => number;
}) {
  const flash = useFlash();
  const [name, setName] = useState("");
  const [department, setDepartment] = useState("Francisco Morazán");

  async function save(item: Partial<Municipality> & { name: string }, id: string | null) {
    try {
      const saved = await api<Municipality>(project.id, id ? `municipalities/${id}` : "municipalities", { method: id ? "PATCH" : "POST", body: item });
      setMunicipalities((prev) => (id ? prev.map((m) => (m.id === id ? saved : m)) : [...prev, saved]).sort((a, b) => a.name.localeCompare(b.name)));
      flash.ok("Municipio guardado.");
      return true;
    } catch (e) {
      flash.fail(e);
      return false;
    }
  }

  return (
    <div className="space-y-4">
      {flash.node}
      <p className="text-sm text-muted-foreground">Registra únicamente municipios confirmados. Los que no tengan presentaciones no se muestran en el sitio.</p>
      <form className="flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); if (await save({ name, department }, null)) setName(""); }}>
        <input className={`${inputClass} max-w-xs`} value={name} onChange={(e) => setName(e.target.value)} placeholder="Nuevo municipio" aria-label="Nombre del municipio" />
        <input className={`${inputClass} max-w-[14rem]`} value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Departamento" />
        <Button type="submit" disabled={!name.trim()}><Plus /> Agregar</Button>
      </form>
      <div className="overflow-hidden rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
            <tr><th className="px-4 py-2 font-medium">Municipio</th><th className="px-4 py-2 font-medium">Departamento</th><th className="px-4 py-2 font-medium">Presentaciones</th><th className="px-4 py-2 font-medium">Confirmado</th><th /></tr>
          </thead>
          <tbody>
            {municipalities.map((m) => (
              <tr key={m.id} className="border-t">
                <td className="px-4 py-2 font-medium">{m.name}</td>
                <td className="px-4 py-2 text-muted-foreground">{m.department}</td>
                <td className="px-4 py-2">{activityCount(m.id)}</td>
                <td className="px-4 py-2"><Toggle checked={m.confirmed} label="" onChange={(v) => void save({ ...m, confirmed: v }, m.id)} /></td>
                <td className="px-2 py-2 text-right">
                  {activityCount(m.id) === 0 && (
                    <ConfirmDelete label={m.name} onConfirm={async () => {
                      try { await api(project.id, `municipalities/${m.id}`, { method: "DELETE" }); setMunicipalities((p) => p.filter((x) => x.id !== m.id)); }
                      catch (e) { flash.fail(errorText(e)); }
                    }} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
