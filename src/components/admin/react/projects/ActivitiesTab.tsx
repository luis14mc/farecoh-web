import { useState } from "react";
import { CalendarPlus, MapPin, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { Activity, Group, MediaItem, Municipality, Project } from "@/services/projects/repository";
import { ACTIVITY_STATUS_LABELS, ACTIVITY_STATUSES, publicActivityState, type ActivityStatus } from "@/services/projects/validation";
import { api, errorText } from "./api";
import { ConfirmDelete, Field, inputClass, MediaPicker, mediaSrc, SectionLabel, textareaClass, Toggle, useFlash } from "./shared";

const STATUS_STYLE: Record<string, string> = {
  scheduled: "bg-sky-50 text-sky-800 ring-sky-200",
  done: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rescheduled: "bg-amber-50 text-amber-800 ring-amber-200",
  cancelled: "bg-red-50 text-red-700 ring-red-200",
  pending: "bg-orange-50 text-orange-800 ring-orange-200",
};

type Form = Omit<Activity, "id" | "project_id" | "municipality_name" | "municipality_slug" | "department" | "group_name" | "group_name_en"> & { id: string | null };

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Tegucigalpa" }).format(new Date());

export function ActivitiesTab({ project, activities, setActivities, municipalities, groups, media, setMedia }: {
  project: Project;
  activities: Activity[];
  setActivities: (update: (prev: Activity[]) => Activity[]) => void;
  municipalities: Municipality[];
  groups: Group[];
  media: MediaItem[];
  setMedia: (update: (prev: MediaItem[]) => MediaItem[]) => void;
}) {
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const flash = useFlash();
  const now = today();
  const pending = activities.filter((a) => a.status === "scheduled" && a.activity_date < now);

  const open = (activity: Activity | null) => {
    setError("");
    setForm(activity ? { ...activity } : {
      id: null, municipality_id: municipalities[0]?.id ?? "", group_id: null, title: null, activity_date: "", activity_time: null,
      venue: null, maps_url: null, status: "scheduled", notes: null, invitation_media_id: null, attendees: null, artists: null, published: true,
      title_en: null, notes_en: null,
    });
  };
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => (f ? { ...f, [key]: value } : f));

  async function save() {
    if (!form) return;
    setSaving(true);
    setError("");
    try {
      const saved = await api<Activity>(project.id, form.id ? `activities/${form.id}` : "activities", { method: form.id ? "PATCH" : "POST", body: form });
      setActivities((prev) => [...prev.filter((a) => a.id !== saved.id), saved].sort((a, b) => a.activity_date.localeCompare(b.activity_date)));
      setForm(null);
      flash.ok("Presentación guardada.");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  async function quickStatus(activity: Activity, status: ActivityStatus) {
    try {
      const saved = await api<Activity>(project.id, `activities/${activity.id}`, {
        method: "PATCH", body: { ...activity, status, ...(status !== "done" ? { attendees: null, artists: null } : {}) },
      });
      setActivities((prev) => prev.map((a) => (a.id === saved.id ? saved : a)));
      flash.ok(`${activity.municipality_name}: ${ACTIVITY_STATUS_LABELS[status].toLowerCase()}.`);
    } catch (e) {
      flash.fail(e);
    }
  }

  async function remove(activity: Activity) {
    try {
      await api(project.id, `activities/${activity.id}`, { method: "DELETE" });
      setActivities((prev) => prev.filter((a) => a.id !== activity.id));
      setForm(null);
    } catch (e) {
      flash.fail(e);
    }
  }

  return (
    <div className="space-y-4">
      {flash.node}
      {pending.length > 0 && (
        <div className="rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-900">
          <strong>{pending.length} {pending.length === 1 ? "presentación pasada sin confirmar" : "presentaciones pasadas sin confirmar"}.</strong>{" "}
          En el sitio aparecen como «Por confirmar». Márcalas como realizadas, reprogramadas o canceladas.
        </div>
      )}
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{activities.length} presentaciones · ordenadas por fecha</p>
        <Button onClick={() => open(null)} disabled={!municipalities.length}><CalendarPlus /> Nueva presentación</Button>
      </div>
      {!municipalities.length && <p className="text-sm text-muted-foreground">Primero registra un municipio en la pestaña «Municipios».</p>}

      <div className="grid gap-2">
        {activities.map((activity) => {
          const state = publicActivityState(activity.status, activity.activity_date, now);
          return (
            <Card key={activity.id} className={cn("shadow-none", !activity.published && "opacity-60")}>
              <CardContent className="flex flex-wrap items-center gap-4 p-3">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-md bg-[#082451] text-center leading-none text-white">
                  <span className="text-base font-bold">{Number(activity.activity_date.slice(8))}</span>
                  <span className="text-[9px] font-semibold uppercase text-[#c9ad60]">
                    {new Intl.DateTimeFormat("es-HN", { month: "short", timeZone: "UTC" }).format(new Date(`${activity.activity_date}T12:00:00Z`)).replace(".", "")}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{activity.title ?? activity.municipality_name}{activity.title && <span className="font-normal text-muted-foreground"> · {activity.municipality_name}</span>}</p>
                  <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                    <span>{activity.activity_time ?? "Hora por confirmar"}</span>
                    <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{activity.venue ?? "Lugar por confirmar"}</span>
                    {activity.group_name && <span>{activity.group_name}</span>}
                    {activity.status === "done" && (activity.attendees != null || activity.artists != null) && (
                      <span>{activity.attendees ?? "—"} asistentes · {activity.artists ?? "—"} artistas</span>
                    )}
                  </p>
                </div>
                {activity.invitation_media_id && <img src={mediaSrc(activity.invitation_media_id)} alt="Invitación" className="hidden h-12 w-10 rounded object-cover sm:block" />}
                <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset", STATUS_STYLE[state.key])}>{state.label}</span>
                <select aria-label="Cambiar estado" className={cn(inputClass, "h-8 w-36 text-xs")} value={activity.status}
                  onChange={(e) => void quickStatus(activity, e.target.value as ActivityStatus)}>
                  {ACTIVITY_STATUSES.map((s) => <option key={s} value={s}>{ACTIVITY_STATUS_LABELS[s]}</option>)}
                </select>
                <Button size="sm" variant="outline" onClick={() => open(activity)}><Pencil /> Editar</Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={form !== null} onOpenChange={(v) => { if (!v && !saving) setForm(null); }}>
        <DialogContent className="flex max-h-[92dvh] max-w-2xl flex-col gap-0 overflow-hidden p-0">
          <div className="border-b border-border/60 px-6 py-4">
            <DialogTitle>{form?.id ? "Editar presentación" : "Nueva presentación"}</DialogTitle>
            <DialogDescription className="text-xs">Registra solo datos confirmados. Lo que no se sepa, déjalo vacío: en el sitio aparece «Por confirmar».</DialogDescription>
          </div>
          {form && (
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <section className="grid gap-4 sm:grid-cols-2">
                <Field label="Municipio *">
                  <select className={inputClass} value={form.municipality_id} onChange={(e) => set("municipality_id", e.target.value)}>
                    {municipalities.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </Field>
                <Field label="Agrupación">
                  <select className={inputClass} value={form.group_id ?? ""} onChange={(e) => set("group_id", e.target.value || null)}>
                    <option value="">— Por confirmar —</option>
                    {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </Field>
                <Field label="Fecha *"><input type="date" className={inputClass} value={form.activity_date} onChange={(e) => set("activity_date", e.target.value)} /></Field>
                <Field label="Hora" hint="Ej.: 6:00 p. m."><input className={inputClass} value={form.activity_time ?? ""} onChange={(e) => set("activity_time", e.target.value || null)} /></Field>
                <Field label="Lugar" className="sm:col-span-2"><input className={inputClass} value={form.venue ?? ""} onChange={(e) => set("venue", e.target.value || null)} placeholder="Plaza central, iglesia, kiosco…" /></Field>
                <Field label="Título especial" hint="Opcional, p. ej. «Inauguración Villa Navideña»." className="sm:col-span-2">
                  <input className={inputClass} value={form.title ?? ""} onChange={(e) => set("title", e.target.value || null)} />
                </Field>
                <Field label="Título especial en inglés" hint="Se muestra en farecoh.org/en. Vacío = se usa el español." className="sm:col-span-2">
                  <input lang="en" className={inputClass} value={form.title_en ?? ""} onChange={(e) => set("title_en", e.target.value || null)} />
                </Field>
                <Field label="Ubicación en Google Maps" hint="Enlace https://maps.app.goo.gl/… (opcional)." className="sm:col-span-2">
                  <input className={inputClass} value={form.maps_url ?? ""} onChange={(e) => set("maps_url", e.target.value || null)} placeholder="https://" />
                </Field>
              </section>

              <section className="grid gap-4 sm:grid-cols-[auto_1fr]">
                <MediaPicker projectId={project.id} kind="invitation" label="Arte oficial de invitación" aspect="aspect-[4/5]"
                  value={form.invitation_media_id} onChange={(id) => set("invitation_media_id", id)} media={media}
                  onMediaAdded={(items) => setMedia((prev) => [...prev, ...items])} />
                <div className="grid content-start gap-4">
                  <Field label="Estado">
                    <select className={inputClass} value={form.status}
                      onChange={(e) => setForm((f) => (f ? { ...f, status: e.target.value as ActivityStatus, ...(e.target.value !== "done" ? { attendees: null, artists: null } : {}) } : f))}>
                      {ACTIVITY_STATUSES.map((s) => <option key={s} value={s}>{ACTIVITY_STATUS_LABELS[s]}</option>)}
                    </select>
                  </Field>
                  <Toggle checked={form.published} onChange={(v) => set("published", v)} label="Visible en el sitio" hint="Desactívalo para ocultarla sin borrarla." />
                </div>
              </section>

              {form.status === "done" && (
                <section className="grid gap-3 rounded-lg border bg-muted/30 p-4">
                  <SectionLabel>Resultados validados</SectionLabel>
                  <p className="text-xs text-muted-foreground">Se suman en «Resultados registrados». Ingresa solo cifras confirmadas (conteo, registro de asistencia), no estimaciones.</p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Personas beneficiadas"><input type="number" min={0} className={inputClass} value={form.attendees ?? ""} onChange={(e) => set("attendees", e.target.value === "" ? null : Number(e.target.value))} /></Field>
                    <Field label="Artistas participantes"><input type="number" min={0} className={inputClass} value={form.artists ?? ""} onChange={(e) => set("artists", e.target.value === "" ? null : Number(e.target.value))} /></Field>
                  </div>
                </section>
              )}

              <Field label="Notas internas" hint="No se muestran en el sitio.">
                <textarea rows={2} className={textareaClass} value={form.notes ?? ""} onChange={(e) => set("notes", e.target.value || null)} />
              </Field>
            </div>
          )}
          <div className="flex flex-col-reverse gap-3 border-t border-border/60 bg-muted/20 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <p role="alert" className="text-sm text-red-700">{error}</p>
              {form?.id && !error && <ConfirmDelete label="presentación" onConfirm={() => void remove(activities.find((a) => a.id === form.id)!)} />}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" disabled={saving} onClick={() => setForm(null)}>Cancelar</Button>
              <Button disabled={saving} onClick={() => void save()}>{saving ? "Guardando…" : "Guardar"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
