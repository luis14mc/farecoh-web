import { useMemo, useState } from "react";
import { ArrowLeft, ExternalLink, Eye, FileText, Plus, Search, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Activity, MediaItem, Municipality, Post, Project } from "@/services/projects/repository";
import { POST_CATEGORIES, POST_CATEGORY_LABELS, SOCIAL_NETWORKS, toSlug, type PostCategory } from "@/services/projects/validation";
import { api, errorText } from "./api";
import { MarkdownEditor } from "./MarkdownEditor";
import { ConfirmDelete, Field, ImageUploader, inputClass, MediaPicker, mediaSrc, SectionLabel, textareaClass, useFlash } from "./shared";

const NETWORK_LABELS: Record<string, string> = { facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", x: "X", otro: "Otra" };
const dateLabel = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("es-HN", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Tegucigalpa" }).format(new Date(iso)) : "—";

interface Draft {
  id: string | null;
  title: string;
  slug: string;
  summary: string;
  body_md: string;
  category: PostCategory;
  cover_media_id: string | null;
  municipality_id: string;
  activity_id: string;
  activity_date: string;
  author: string;
  published_at: string;
  social_links: Array<{ network: string; url: string }>;
  status: "draft" | "published";
  pinned: boolean;
  title_en: string;
  summary_en: string;
  body_md_en: string;
}

const emptyDraft = (): Draft => ({
  id: null, title: "", slug: "", summary: "", body_md: "", category: "coverage", cover_media_id: null,
  municipality_id: "", activity_id: "", activity_date: "", author: "Comunicaciones FARECOH", published_at: "",
  social_links: [], status: "draft", pinned: false, title_en: "", summary_en: "", body_md_en: "",
});

const fromPost = (post: Post): Draft => ({
  id: post.id, title: post.title, slug: post.slug, summary: post.summary ?? "", body_md: post.body_md, category: post.category,
  cover_media_id: post.cover_media_id, municipality_id: post.municipality_id ?? "", activity_id: post.activity_id ?? "",
  activity_date: post.activity_date ?? "", author: post.author,
  published_at: post.published_at ? new Date(post.published_at).toLocaleDateString("en-CA", { timeZone: "America/Tegucigalpa" }) : "",
  social_links: post.social_links, status: post.status, pinned: post.pinned ?? false,
  title_en: post.title_en ?? "", summary_en: post.summary_en ?? "", body_md_en: post.body_md_en ?? "",
});

export function PostsTab({ project, posts, setPosts, media, setMedia, municipalities, activities }: {
  project: Project;
  posts: Post[];
  setPosts: (update: (prev: Post[]) => Post[]) => void;
  media: MediaItem[];
  setMedia: (update: (prev: MediaItem[]) => MediaItem[]) => void;
  municipalities: Municipality[];
  activities: Activity[];
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState("");
  const flash = useFlash();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? posts.filter((p) => `${p.title} ${p.municipality_name ?? ""}`.toLowerCase().includes(q)) : posts;
  }, [posts, query]);

  const gallery = draft?.id ? media.filter((m) => m.post_id === draft.id && m.kind === "photo") : [];
  const editorImages = draft?.id ? [...gallery, ...media.filter((m) => m.kind === "photo" && m.post_id !== draft.id)] : media.filter((m) => m.kind === "photo");
  const municipalityActivities = activities.filter((a) => !draft?.municipality_id || a.municipality_id === draft.municipality_id);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));

  async function save(status: "draft" | "published", { quiet = false } = {}) {
    if (!draft) return null;
    setSaving(true);
    setErrors("");
    try {
      const body = { ...draft, status, slug: draft.slug || undefined, municipality_id: draft.municipality_id || null, activity_id: draft.activity_id || null,
        activity_date: draft.activity_date || null, published_at: draft.published_at || null };
      const saved = await api<Post>(project.id, draft.id ? `posts/${draft.id}` : "posts", { method: draft.id ? "PATCH" : "POST", body });
      setPosts((prev) => (draft.id ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev]));
      setDraft(fromPost(saved));
      if (!quiet) flash.ok(status === "published" ? "Nota publicada." : "Borrador guardado.");
      return saved;
    } catch (error) {
      setErrors(errorText(error));
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function ensureSaved() {
    if (draft?.id) return draft.id;
    if (!draft?.title.trim()) {
      setErrors("Escribe el título antes de subir fotos (se guardará como borrador).");
      return null;
    }
    return (await save("draft", { quiet: true }))?.id ?? null;
  }

  async function updatePhoto(item: MediaItem, patch: Partial<MediaItem>) {
    try {
      const saved = await api<MediaItem>(project.id, `media/${item.id}`, { method: "PATCH", body: { ...item, ...patch } });
      setMedia((prev) => prev.map((m) => (m.id === saved.id ? saved : m)));
    } catch (error) {
      flash.fail(error);
    }
  }

  async function removePhoto(item: MediaItem) {
    try {
      await api(project.id, `media/${item.id}`, { method: "DELETE" });
      setMedia((prev) => prev.filter((m) => m.id !== item.id));
      if (draft?.cover_media_id === item.id) set("cover_media_id", null);
    } catch (error) {
      flash.fail(error);
    }
  }

  async function removePost(post: Post) {
    try {
      await api(project.id, `posts/${post.id}`, { method: "DELETE" });
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
      setDraft(null);
      flash.ok("Nota eliminada.");
    } catch (error) {
      flash.fail(error);
    }
  }

  const previewUrl = (slug: string) => `/proyectos/${project.slug}/noticias/${slug}?vista-previa=1`;

  /* ─────────── Lista ─────────── */
  if (!draft) {
    return (
      <div className="space-y-4">
        {flash.node}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar notas" className="pl-9" aria-label="Buscar notas" />
          </div>
          <Button onClick={() => { setErrors(""); setDraft(emptyDraft()); }}><Plus /> Nueva nota de prensa</Button>
        </div>
        {filtered.length === 0 ? (
          <Card className="border-dashed shadow-none">
            <CardContent className="flex flex-col items-center gap-2 py-14 text-center">
              <FileText className="h-9 w-9 text-muted-foreground/60" />
              <p className="font-semibold">{posts.length ? "Ninguna nota coincide" : "Aún no hay notas de prensa"}</p>
              {!posts.length && <p className="max-w-sm text-sm text-muted-foreground">Crea la primera nota con la cobertura de una presentación. Puedes guardarla como borrador y publicarla cuando esté lista.</p>}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-2">
            {filtered.map((post) => (
              <Card key={post.id} className="border-border/70 shadow-none transition-colors hover:border-border">
                <CardContent className="flex items-center gap-4 p-3">
                  <div className="h-14 w-20 shrink-0 overflow-hidden rounded-md bg-muted">
                    {post.cover_media_id && <img src={mediaSrc(post.cover_media_id)} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <button type="button" className="min-w-0 flex-1 text-left" onClick={() => { setErrors(""); setDraft(fromPost(post)); }}>
                    <p className="truncate font-semibold">{post.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {POST_CATEGORY_LABELS[post.category]}{post.municipality_name ? ` · ${post.municipality_name}` : ""} · {post.photo_count} fotos
                    </p>
                  </button>
                  <div className="hidden text-right text-xs sm:block">
                    <span className={cn("rounded-full px-2 py-0.5 font-medium ring-1 ring-inset",
                      post.status === "published" ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-amber-50 text-amber-800 ring-amber-200")}>
                      {post.status === "published" ? "Publicada" : "Borrador"}
                    </span>
                    {post.pinned && <span className="ml-1.5 text-xs font-medium text-muted-foreground">· Fijada</span>}
                    <p className="mt-1 text-muted-foreground">{post.status === "published" ? dateLabel(post.published_at) : `Editada ${dateLabel(post.updated_at)}`}</p>
                  </div>
                  <Button variant="ghost" size="sm" asChild>
                    <a href={post.status === "published" ? `/proyectos/${project.slug}/noticias/${post.slug}` : previewUrl(post.slug)} target="_blank" rel="noreferrer" aria-label="Ver en el sitio">
                      <ExternalLink />
                    </a>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  /* ─────────── Editor ─────────── */
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => setDraft(null)}><ArrowLeft /> Todas las notas</Button>
        <div className="flex flex-wrap items-center gap-2">
          {draft.id && (
            <Button variant="outline" size="sm" asChild>
              <a href={previewUrl(draft.slug)} target="_blank" rel="noreferrer"><Eye /> Vista previa</a>
            </Button>
          )}
          <Button variant="outline" size="sm" disabled={saving} onClick={() => void save("draft")}>
            {draft.status === "published" ? "Pasar a borrador" : "Guardar borrador"}
          </Button>
          <Button size="sm" disabled={saving} onClick={() => void save("published")}>
            {saving ? "Guardando…" : draft.status === "published" ? "Guardar cambios" : "Publicar"}
          </Button>
        </div>
      </div>
      {flash.node}
      {errors && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800">{errors}</div>}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          <Card className="shadow-none"><CardContent className="grid gap-4 p-5">
            <Field label="Título *" htmlFor="post-title">
              <input id="post-title" className={cn(inputClass, "h-11 text-base font-semibold")} value={draft.title}
                onChange={(e) => set("title", e.target.value)} placeholder="Big Band llena de música la Plaza Otop de Valle de Ángeles" maxLength={180} />
            </Field>
            <Field label="Resumen" hint={`${draft.summary.length}/400 · aparece en las tarjetas y al compartir en redes.`}>
              <textarea className={textareaClass} rows={2} maxLength={400} value={draft.summary} onChange={(e) => set("summary", e.target.value)} />
            </Field>
            <Field label="Contenido *" hint="Usa la barra para subtítulos, negritas, listas, citas, enlaces y fotos. Revisa con «Vista previa».">
              <MarkdownEditor value={draft.body_md} onChange={(v) => set("body_md", v)} images={editorImages} id="post-body" />
            </Field>
          </CardContent></Card>

          <Card className="shadow-none"><CardContent className="grid gap-4 p-5">
            <div>
              <SectionLabel>Versión en inglés</SectionLabel>
              <p className="mt-1 text-xs text-muted-foreground">Se muestra en farecoh.org/en. Si la dejas vacía, la nota aparece en español en la versión en inglés.</p>
            </div>
            <Field label="Título en inglés">
              <input lang="en" className={inputClass} value={draft.title_en} maxLength={180} onChange={(e) => set("title_en", e.target.value)} />
            </Field>
            <Field label="Resumen en inglés" hint={`${draft.summary_en.length}/400`}>
              <textarea lang="en" className={textareaClass} rows={2} maxLength={400} value={draft.summary_en} onChange={(e) => set("summary_en", e.target.value)} />
            </Field>
            <Field label="Contenido en inglés">
              <MarkdownEditor value={draft.body_md_en} onChange={(v) => set("body_md_en", v)} images={editorImages} id="post-body-en" />
            </Field>
          </CardContent></Card>

          <Card className="shadow-none"><CardContent className="grid gap-3 p-5">
            <div className="flex items-center justify-between">
              <SectionLabel>Galería fotográfica · {gallery.length}</SectionLabel>
              {!draft.id && <span className="text-[11px] text-muted-foreground">Al subir fotos la nota se guarda como borrador.</span>}
            </div>
            <ImageUploader projectId={project.id} kind="photo"
              extra={{ post_id: draft.id, municipality_id: draft.municipality_id || null, activity_id: draft.activity_id || null }}
              onUploaded={(items) => {
                setMedia((prev) => [...prev, ...items]);
                if (!draft.cover_media_id && items[0]) set("cover_media_id", items[0].id);
              }} />
            {!draft.id && draft.title.trim() && (
              <Button type="button" variant="outline" size="sm" className="justify-self-start" onClick={() => void ensureSaved()}>Guardar borrador para habilitar la galería</Button>
            )}
            {gallery.length > 0 && (
              <ul className="grid gap-2">
                {gallery.map((item) => (
                  <li key={item.id} className="flex items-start gap-3 rounded-md border p-2">
                    <img src={mediaSrc(item.id)} alt="" className="h-16 w-24 shrink-0 rounded object-cover" />
                    <div className="grid flex-1 gap-1.5 sm:grid-cols-[1fr_10rem]">
                      <input className={inputClass} placeholder="Descripción (texto alternativo)" defaultValue={item.caption ?? ""}
                        onBlur={(e) => e.target.value !== (item.caption ?? "") && void updatePhoto(item, { caption: e.target.value || null })} />
                      <input className={inputClass} placeholder="Crédito" defaultValue={item.credit ?? ""}
                        onBlur={(e) => e.target.value !== (item.credit ?? "") && void updatePhoto(item, { credit: e.target.value || null })} />
                    </div>
                    <Button type="button" size="sm" variant={draft.cover_media_id === item.id ? "secondary" : "ghost"} title="Usar como portada"
                      onClick={() => set("cover_media_id", item.id)}>
                      <Star className={draft.cover_media_id === item.id ? "fill-amber-400 text-amber-500" : ""} />
                    </Button>
                    <ConfirmDelete label="foto" onConfirm={() => void removePhoto(item)} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent></Card>
        </div>

        <div className="space-y-4">
          <Card className="shadow-none"><CardContent className="grid gap-4 p-5">
            <SectionLabel>Publicación</SectionLabel>
            <MediaPicker projectId={project.id} label="Imagen de portada" value={draft.cover_media_id} onChange={(id) => set("cover_media_id", id)}
              media={media} onMediaAdded={(items) => setMedia((prev) => [...prev, ...items])} />
            <Field label="Categoría">
              <select className={inputClass} value={draft.category} onChange={(e) => set("category", e.target.value as PostCategory)}>
                {POST_CATEGORIES.map((c) => <option key={c} value={c}>{POST_CATEGORY_LABELS[c]}</option>)}
              </select>
            </Field>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-0.5 size-4" checked={draft.pinned} onChange={(e) => set("pinned", e.target.checked)} />
              <span><span className="font-medium">Fijar arriba</span><span className="block text-xs text-muted-foreground">La nota aparece primero en el listado y en la portada.</span></span>
            </label>
            <Field label="Fecha de publicación" hint="Vacía = el momento en que se publica.">
              <input type="date" className={inputClass} value={draft.published_at} onChange={(e) => set("published_at", e.target.value)} />
            </Field>
            <Field label="Autor institucional">
              <input className={inputClass} value={draft.author} onChange={(e) => set("author", e.target.value)} maxLength={120} />
            </Field>
            <Field label="Dirección web" hint={`/noticias/${draft.slug || toSlug(draft.title) || "…"}`}>
              <input className={inputClass} value={draft.slug} placeholder={toSlug(draft.title) || "se-genera-del-titulo"} onChange={(e) => set("slug", e.target.value)} />
            </Field>
          </CardContent></Card>

          <Card className="shadow-none"><CardContent className="grid gap-4 p-5">
            <SectionLabel>Actividad relacionada</SectionLabel>
            <Field label="Municipio">
              <select className={inputClass} value={draft.municipality_id}
                onChange={(e) => setDraft((d) => (d ? { ...d, municipality_id: e.target.value, activity_id: "" } : d))}>
                <option value="">— Ninguno —</option>
                {municipalities.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </Field>
            <Field label="Presentación">
              <select className={inputClass} value={draft.activity_id} onChange={(e) => {
                const activity = activities.find((a) => a.id === e.target.value);
                setDraft((d) => (d ? { ...d, activity_id: e.target.value, municipality_id: activity?.municipality_id ?? d.municipality_id,
                  activity_date: activity?.activity_date ?? d.activity_date } : d));
              }}>
                <option value="">— Ninguna —</option>
                {municipalityActivities.map((a) => (
                  <option key={a.id} value={a.id}>{a.activity_date} · {a.municipality_name}{a.group_name ? ` · ${a.group_name}` : ""}</option>
                ))}
              </select>
            </Field>
            <Field label="Fecha de la actividad">
              <input type="date" className={inputClass} value={draft.activity_date} onChange={(e) => set("activity_date", e.target.value)} />
            </Field>
          </CardContent></Card>

          <Card className="shadow-none"><CardContent className="grid gap-3 p-5">
            <SectionLabel>Publicaciones en redes</SectionLabel>
            {draft.social_links.map((link, index) => (
              <div key={index} className="flex gap-2">
                <select className={cn(inputClass, "w-28")} value={link.network}
                  onChange={(e) => set("social_links", draft.social_links.map((l, i) => (i === index ? { ...l, network: e.target.value } : l)))}>
                  {SOCIAL_NETWORKS.map((n) => <option key={n} value={n}>{NETWORK_LABELS[n]}</option>)}
                </select>
                <input className={inputClass} placeholder="https://…" value={link.url}
                  onChange={(e) => set("social_links", draft.social_links.map((l, i) => (i === index ? { ...l, url: e.target.value } : l)))} />
                <Button type="button" size="icon" variant="ghost" aria-label="Quitar enlace"
                  onClick={() => set("social_links", draft.social_links.filter((_, i) => i !== index))}><X /></Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" className="justify-self-start" disabled={draft.social_links.length >= 10}
              onClick={() => set("social_links", [...draft.social_links, { network: "facebook", url: "" }])}><Plus /> Agregar enlace</Button>
          </CardContent></Card>

          {draft.id && (
            <div className="flex items-center justify-between rounded-lg border border-red-100 px-4 py-3 text-sm">
              <span className="text-muted-foreground">Eliminar esta nota</span>
              <ConfirmDelete label="nota" onConfirm={() => void removePost(posts.find((p) => p.id === draft.id)!)} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
