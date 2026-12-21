/**
 * Acceso a datos del módulo de proyectos. Toda escritura queda en audit_logs.
 */
import { getDbPool, queryOne, queryRows } from "@/lib/db";
import {
  isUuid,
  ProjectError,
  type ActivityInput,
  type ActivityStatus,
  type GroupInput,
  type MunicipalityInput,
  type PostCategory,
  type PostInput,
  type ProjectInput,
  type PublishStatus,
} from "./validation";

export interface Partner {
  name: string;
  media_id: string | null;
  url: string | null;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  tagline: string | null;
  summary: string | null;
  body_md: string | null;
  period_start: string | null;
  period_end: string | null;
  region: string | null;
  planned_scope: string | null;
  cover_media_id: string | null;
  partners: Partner[];
  status: PublishStatus;
  featured: boolean;
  updated_at: string;
  title_en: string | null;
  tagline_en: string | null;
  summary_en: string | null;
  body_md_en: string | null;
  region_en: string | null;
}

export interface Group {
  id: string;
  project_id: string;
  slug: string;
  name: string;
  description: string | null;
  photo_media_id: string | null;
  members_count: number | null;
  sort_order: number;
  name_en: string | null;
  description_en: string | null;
}

export interface Municipality {
  id: string;
  project_id: string;
  slug: string;
  name: string;
  department: string;
  description: string | null;
  photo_media_id: string | null;
  latitude: number | null;
  longitude: number | null;
  confirmed: boolean;
  description_en: string | null;
}

export interface Activity {
  id: string;
  project_id: string;
  municipality_id: string;
  municipality_name: string;
  municipality_slug: string;
  department: string;
  group_id: string | null;
  group_name: string | null;
  title: string | null;
  activity_date: string;
  activity_time: string | null;
  venue: string | null;
  maps_url: string | null;
  status: ActivityStatus;
  notes: string | null;
  invitation_media_id: string | null;
  attendees: number | null;
  artists: number | null;
  published: boolean;
  title_en: string | null;
  notes_en: string | null;
  group_name_en: string | null;
}

export interface Post {
  id: string;
  project_id: string;
  slug: string;
  title: string;
  summary: string | null;
  body_md: string;
  category: PostCategory;
  cover_media_id: string | null;
  municipality_id: string | null;
  municipality_name: string | null;
  activity_id: string | null;
  activity_date: string | null;
  author: string;
  social_links: Array<{ network: string; url: string }>;
  pinned: boolean;
  status: PublishStatus;
  published_at: string | null;
  updated_at: string;
  photo_count: number;
  title_en: string | null;
  summary_en: string | null;
  body_md_en: string | null;
}

export interface MediaItem {
  id: string;
  project_id: string | null;
  kind: "photo" | "logo" | "invitation" | "cover";
  width: number;
  height: number;
  caption: string | null;
  credit: string | null;
  municipality_id: string | null;
  activity_id: string | null;
  post_id: string | null;
  sort_order: number;
  published: boolean;
  original_name: string | null;
  created_at: string;
  caption_en: string | null;
}

type Client = import("pg").PoolClient;

async function audit(client: Client, action: string, entity: string, id: string, actor: string) {
  await client.query(
    "INSERT INTO public.audit_logs (action, entity, entity_id, performed_by) VALUES ($1, $2, $3, $4)",
    [action, entity, id, actor],
  );
}

async function inTransaction<T>(run: (client: Client) => Promise<T>): Promise<T> {
  const client = await getDbPool().connect();
  try {
    await client.query("BEGIN");
    const result = await run(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    const code = (error as { code?: string }).code;
    if (code === "23505") throw new ProjectError("Ya existe un registro con esa dirección web (slug).", 409);
    if (code === "23503") throw new ProjectError("Hay registros relacionados que impiden la operación.", 409);
    throw error;
  } finally {
    client.release();
  }
}

function requireId(id: string, label = "Registro") {
  if (!isUuid(id)) throw new ProjectError(`${label} no encontrado.`, 404);
}

/* ─────────── Proyectos ─────────── */

/** Guarda los campos en inglés (opcionales) de un registro recién creado o editado. */
const ENGLISH_TABLES = {
  projects: ["title_en", "tagline_en", "summary_en", "body_md_en", "region_en"],
  project_groups: ["name_en", "description_en"],
  project_municipalities: ["description_en"],
  project_activities: ["title_en", "notes_en"],
  project_posts: ["title_en", "summary_en", "body_md_en"],
  project_media: ["caption_en"],
} as const;

async function saveEnglish<T extends keyof typeof ENGLISH_TABLES>(
  client: Client,
  table: T,
  id: string,
  english: Partial<Record<(typeof ENGLISH_TABLES)[T][number], string | null>>,
) {
  const columns = ENGLISH_TABLES[table];
  const values = columns.map((column) => (english as Record<string, string | null | undefined>)[column] ?? null);
  await client.query(
    `UPDATE public.${table} SET (${columns.join(", ")}) = ROW(${columns.map((_, i) => `$${i + 1}`).join(", ")}) WHERE id = $${columns.length + 1}`,
    [...values, id],
  );
}

const projectFields = `p.id, p.slug, p.title, p.tagline, p.summary, p.body_md,
  p.title_en, p.tagline_en, p.summary_en, p.body_md_en, p.region_en,
  p.period_start::text AS period_start, p.period_end::text AS period_end, p.region, p.planned_scope,
  p.cover_media_id, p.partners, p.status, p.featured, p.updated_at`;

export function listProjects({ includeDrafts = false } = {}) {
  return queryRows<Project>(
    `SELECT ${projectFields} FROM public.projects p
     WHERE ($1 OR p.status = 'published')
     ORDER BY p.featured DESC, p.period_start DESC NULLS LAST, p.title`,
    [includeDrafts],
  );
}

export function getProjectBySlug(slug: string, { includeDrafts = false } = {}) {
  return queryOne<Project>(
    `SELECT ${projectFields} FROM public.projects p WHERE p.slug = $1 AND ($2 OR p.status = 'published')`,
    [slug, includeDrafts],
  );
}

export function getProjectById(id: string) {
  if (!isUuid(id)) return Promise.resolve(null);
  return queryOne<Project>(`SELECT ${projectFields} FROM public.projects p WHERE p.id = $1`, [id]);
}

export function saveProject(id: string | null, input: ProjectInput, actor: string) {
  if (id) requireId(id, "Proyecto");
  return inTransaction(async (client) => {
    const values = [input.slug, input.title, input.tagline, input.summary, input.body_md, input.period_start,
      input.period_end, input.region, input.planned_scope, input.cover_media_id, JSON.stringify(input.partners),
      input.status, input.featured];
    const { rows } = id
      ? await client.query<Project>(
          `UPDATE public.projects p SET (slug, title, tagline, summary, body_md, period_start, period_end, region,
             planned_scope, cover_media_id, partners, status, featured) = ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13)
           WHERE p.id = $14 RETURNING ${projectFields}`,
          [...values, id],
        )
      : await client.query<Project>(
          `INSERT INTO public.projects AS p (slug, title, tagline, summary, body_md, period_start, period_end, region,
             planned_scope, cover_media_id, partners, status, featured)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13) RETURNING ${projectFields}`,
          values,
        );
    if (!rows[0]) throw new ProjectError("Proyecto no encontrado.", 404);
    await saveEnglish(client, "projects", rows[0].id, input.english);
    await audit(client, id ? "project_updated" : "project_created", "projects", rows[0].id, actor);
    return { ...rows[0], ...input.english };
  });
}

/* ─────────── Agrupaciones ─────────── */

export function listGroups(projectId: string) {
  return queryRows<Group>(
    "SELECT * FROM public.project_groups WHERE project_id = $1 ORDER BY sort_order, name",
    [projectId],
  );
}

export function saveGroup(projectId: string, id: string | null, input: GroupInput, actor: string) {
  requireId(projectId, "Proyecto");
  if (id) requireId(id, "Agrupación");
  return inTransaction(async (client) => {
    const values = [input.slug, input.name, input.description, input.photo_media_id, input.members_count, input.sort_order];
    const { rows } = id
      ? await client.query<Group>(
          `UPDATE public.project_groups SET (slug, name, description, photo_media_id, members_count, sort_order) =
           ($1,$2,$3,$4,$5,$6) WHERE id = $7 AND project_id = $8 RETURNING *`,
          [...values, id, projectId],
        )
      : await client.query<Group>(
          `INSERT INTO public.project_groups (slug, name, description, photo_media_id, members_count, sort_order, project_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
          [...values, projectId],
        );
    if (!rows[0]) throw new ProjectError("Agrupación no encontrada.", 404);
    await saveEnglish(client, "project_groups", rows[0].id, input.english);
    await audit(client, id ? "project_group_updated" : "project_group_created", "project_groups", rows[0].id, actor);
    return { ...rows[0], ...input.english };
  });
}

/* ─────────── Municipios ─────────── */

export function listMunicipalities(projectId: string) {
  return queryRows<Municipality>(
    `SELECT id, project_id, slug, name, department, description, description_en, photo_media_id,
       latitude::float8 AS latitude, longitude::float8 AS longitude, confirmed
     FROM public.project_municipalities WHERE project_id = $1 ORDER BY name`,
    [projectId],
  );
}

export function saveMunicipality(projectId: string, id: string | null, input: MunicipalityInput, actor: string) {
  requireId(projectId, "Proyecto");
  if (id) requireId(id, "Municipio");
  return inTransaction(async (client) => {
    const values = [input.slug, input.name, input.department, input.description, input.photo_media_id,
      input.latitude, input.longitude, input.confirmed];
    const returning = `RETURNING id, project_id, slug, name, department, description, description_en, photo_media_id,
      latitude::float8 AS latitude, longitude::float8 AS longitude, confirmed`;
    const { rows } = id
      ? await client.query<Municipality>(
          `UPDATE public.project_municipalities SET (slug, name, department, description, photo_media_id, latitude, longitude, confirmed) =
           ($1,$2,$3,$4,$5,$6,$7,$8) WHERE id = $9 AND project_id = $10 ${returning}`,
          [...values, id, projectId],
        )
      : await client.query<Municipality>(
          `INSERT INTO public.project_municipalities (slug, name, department, description, photo_media_id, latitude, longitude, confirmed, project_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ${returning}`,
          [...values, projectId],
        );
    if (!rows[0]) throw new ProjectError("Municipio no encontrado.", 404);
    await saveEnglish(client, "project_municipalities", rows[0].id, input.english);
    await audit(client, id ? "project_municipality_updated" : "project_municipality_created", "project_municipalities", rows[0].id, actor);
    return { ...rows[0], ...input.english };
  });
}

/* ─────────── Agenda ─────────── */

const activitySelect = `SELECT a.id, a.project_id, a.municipality_id, m.name AS municipality_name, m.slug AS municipality_slug,
    m.department, a.group_id, g.name AS group_name, g.name_en AS group_name_en, a.title, a.title_en,
    a.activity_date::text AS activity_date, a.activity_time,
    a.venue, a.maps_url, a.status, a.notes, a.notes_en, a.invitation_media_id, a.attendees, a.artists, a.published
  FROM public.project_activities a
  JOIN public.project_municipalities m ON m.id = a.municipality_id
  LEFT JOIN public.project_groups g ON g.id = a.group_id`;

export function listActivities(projectId: string, { includeUnpublished = false } = {}) {
  return queryRows<Activity>(
    `${activitySelect} WHERE a.project_id = $1 AND ($2 OR a.published)
     ORDER BY a.activity_date, a.activity_time NULLS LAST, m.name`,
    [projectId, includeUnpublished],
  );
}

export function saveActivity(projectId: string, id: string | null, input: ActivityInput, actor: string) {
  requireId(projectId, "Proyecto");
  if (id) requireId(id, "Actividad");
  return inTransaction(async (client) => {
    // El municipio y la agrupación deben pertenecer al mismo proyecto.
    const owner = await client.query(
      `SELECT (SELECT count(*) FROM public.project_municipalities WHERE id = $1 AND project_id = $3)::int AS m,
              (SELECT count(*) FROM public.project_groups WHERE id = $2 AND project_id = $3)::int AS g`,
      [input.municipality_id, input.group_id, projectId],
    );
    if (!owner.rows[0].m) throw new ProjectError("El municipio no pertenece a este proyecto.");
    if (input.group_id && !owner.rows[0].g) throw new ProjectError("La agrupación no pertenece a este proyecto.");
    const values = [input.municipality_id, input.group_id, input.title, input.activity_date, input.activity_time,
      input.venue, input.maps_url, input.status, input.notes, input.invitation_media_id, input.attendees,
      input.artists, input.published];
    const { rows } = id
      ? await client.query<{ id: string }>(
          `UPDATE public.project_activities SET (municipality_id, group_id, title, activity_date, activity_time, venue,
             maps_url, status, notes, invitation_media_id, attendees, artists, published) =
           ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) WHERE id = $14 AND project_id = $15 RETURNING id`,
          [...values, id, projectId],
        )
      : await client.query<{ id: string }>(
          `INSERT INTO public.project_activities (municipality_id, group_id, title, activity_date, activity_time, venue,
             maps_url, status, notes, invitation_media_id, attendees, artists, published, project_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING id`,
          [...values, projectId],
        );
    if (!rows[0]) throw new ProjectError("Actividad no encontrada.", 404);
    await saveEnglish(client, "project_activities", rows[0].id, input.english);
    if (input.invitation_media_id) {
      await client.query(
        "UPDATE public.project_media SET activity_id = $1, municipality_id = $2, kind = 'invitation' WHERE id = $3 AND project_id = $4",
        [rows[0].id, input.municipality_id, input.invitation_media_id, projectId],
      );
    }
    await audit(client, id ? "project_activity_updated" : "project_activity_created", "project_activities", rows[0].id, actor);
    const saved = await client.query<Activity>(`${activitySelect} WHERE a.id = $1`, [rows[0].id]);
    return saved.rows[0];
  });
}

/* ─────────── Noticias ─────────── */

const postSelect = `SELECT n.id, n.project_id, n.slug, n.title, n.summary, n.body_md,
    n.title_en, n.summary_en, n.body_md_en, n.category, n.cover_media_id,
    n.municipality_id, m.name AS municipality_name, n.activity_id, n.activity_date::text AS activity_date, n.author,
    n.social_links, n.status, n.pinned, n.published_at, n.updated_at,
    (SELECT count(*)::int FROM public.project_media pm WHERE pm.post_id = n.id AND pm.kind = 'photo' AND pm.published) AS photo_count
  FROM public.project_posts n
  LEFT JOIN public.project_municipalities m ON m.id = n.municipality_id`;

export function listPosts(projectId: string, { includeDrafts = false, category = null as PostCategory | null, limit = 100 } = {}) {
  return queryRows<Post>(
    `${postSelect} WHERE n.project_id = $1 AND ($2 OR (n.status = 'published' AND n.published_at <= now()))
       AND ($3::text IS NULL OR n.category = $3)
     ORDER BY n.pinned DESC, n.published_at DESC NULLS FIRST, n.updated_at DESC LIMIT $4`,
    [projectId, includeDrafts, category, limit],
  );
}

/** Últimas notas publicadas de todos los proyectos publicados (portada del sitio). */
export function listLatestPublishedPosts(limit = 3) {
  return queryRows<Post & { project_slug: string; project_title: string; project_title_en: string | null }>(
    `SELECT q.*, p.slug AS project_slug, p.title AS project_title, p.title_en AS project_title_en
     FROM (${postSelect} WHERE n.status = 'published' AND n.published_at <= now()) q
     JOIN public.projects p ON p.id = q.project_id AND p.status = 'published'
     ORDER BY q.pinned DESC, q.published_at DESC LIMIT $1`,
    [limit],
  );
}

export function getPostBySlug(projectId: string, slug: string, { includeDrafts = false } = {}) {
  return queryOne<Post>(
    `${postSelect} WHERE n.project_id = $1 AND n.slug = $2 AND ($3 OR (n.status = 'published' AND n.published_at <= now()))`,
    [projectId, slug, includeDrafts],
  );
}

export function savePost(projectId: string, id: string | null, input: PostInput, actor: string) {
  requireId(projectId, "Proyecto");
  if (id) requireId(id, "Noticia");
  return inTransaction(async (client) => {
    if (input.municipality_id) {
      const ok = await client.query("SELECT 1 FROM public.project_municipalities WHERE id = $1 AND project_id = $2", [input.municipality_id, projectId]);
      if (!ok.rowCount) throw new ProjectError("El municipio no pertenece a este proyecto.");
    }
    if (input.activity_id) {
      const ok = await client.query("SELECT 1 FROM public.project_activities WHERE id = $1 AND project_id = $2", [input.activity_id, projectId]);
      if (!ok.rowCount) throw new ProjectError("La actividad no pertenece a este proyecto.");
    }
    // Fecha de publicación: la indicada, o «ahora» al publicar por primera vez.
    const publishedAt = input.published_at
      ? `${input.published_at}T12:00:00-06:00`
      : null;
    const values = [input.slug, input.title, input.summary, input.body_md, input.category, input.cover_media_id,
      input.municipality_id, input.activity_id, input.activity_date, input.author, JSON.stringify(input.social_links),
      input.status, publishedAt];
    const { rows } = id
      ? await client.query<{ id: string }>(
          `UPDATE public.project_posts SET (slug, title, summary, body_md, category, cover_media_id, municipality_id,
             activity_id, activity_date, author, social_links, status, published_at) =
           ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,
             CASE WHEN $12 = 'published' THEN COALESCE($13::timestamptz, published_at, now()) ELSE $13::timestamptz END)
           WHERE id = $14 AND project_id = $15 RETURNING id`,
          [...values, id, projectId],
        )
      : await client.query<{ id: string }>(
          `INSERT INTO public.project_posts (slug, title, summary, body_md, category, cover_media_id, municipality_id,
             activity_id, activity_date, author, social_links, status, published_at, project_id, created_by)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,
             CASE WHEN $12 = 'published' THEN COALESCE($13::timestamptz, now()) ELSE $13::timestamptz END, $14, $15)
           RETURNING id`,
          [...values, projectId, actor],
        );
    if (!rows[0]) throw new ProjectError("Noticia no encontrada.", 404);
    await saveEnglish(client, "project_posts", rows[0].id, input.english);
    await client.query("UPDATE public.project_posts SET pinned = $1 WHERE id = $2", [input.pinned, rows[0].id]);
    if (input.cover_media_id) {
      await client.query("UPDATE public.project_media SET post_id = COALESCE(post_id, $1) WHERE id = $2 AND project_id = $3", [rows[0].id, input.cover_media_id, projectId]);
    }
    await audit(client, id ? "project_post_updated" : "project_post_created", "project_posts", rows[0].id, actor);
    const saved = await client.query<Post>(`${postSelect} WHERE n.id = $1`, [rows[0].id]);
    return saved.rows[0];
  });
}

/* ─────────── Eliminar ─────────── */

const DELETABLE = {
  groups: "project_groups",
  municipalities: "project_municipalities",
  activities: "project_activities",
  posts: "project_posts",
  media: "project_media",
} as const;
export type DeletableResource = keyof typeof DELETABLE;

export function deleteResource(projectId: string, resource: DeletableResource, id: string, actor: string) {
  requireId(projectId, "Proyecto");
  requireId(id);
  const table = DELETABLE[resource];
  return inTransaction(async (client) => {
    if (resource === "municipalities") {
      const used = await client.query("SELECT 1 FROM public.project_activities WHERE municipality_id = $1 LIMIT 1", [id]);
      if (used.rowCount) throw new ProjectError("Este municipio tiene presentaciones en la agenda. Elimínalas o cámbialas primero.", 409);
    }
    const { rowCount } = await client.query(`DELETE FROM public.${table} WHERE id = $1 AND project_id = $2`, [id, projectId]);
    if (!rowCount) throw new ProjectError("Registro no encontrado.", 404);
    await audit(client, `${table}_deleted`, table, id, actor);
    return { ok: true };
  });
}

/* ─────────── Medios ─────────── */

const mediaFields = `id, project_id, kind, width, height, caption, caption_en, credit, municipality_id, activity_id, post_id,
  sort_order, published, original_name, created_at`;

export function listMedia(projectId: string, filter: { kind?: MediaItem["kind"]; postId?: string; activityId?: string; municipalityId?: string; publishedOnly?: boolean } = {}) {
  return queryRows<MediaItem>(
    `SELECT ${mediaFields} FROM public.project_media
     WHERE project_id = $1
       AND ($2::text IS NULL OR kind = $2)
       AND ($3::uuid IS NULL OR post_id = $3)
       AND ($4::uuid IS NULL OR activity_id = $4)
       AND ($5::uuid IS NULL OR municipality_id = $5)
       AND (NOT $6 OR published)
     ORDER BY sort_order, created_at`,
    [projectId, filter.kind ?? null, filter.postId ?? null, filter.activityId ?? null, filter.municipalityId ?? null, filter.publishedOnly ?? false],
  );
}

export function insertMedia(
  projectId: string,
  image: { bytes: Buffer; thumb: Buffer; width: number; height: number },
  meta: { kind: MediaItem["kind"]; original_name: string | null; original_size: number; caption: string | null; credit: string | null;
    municipality_id: string | null; activity_id: string | null; post_id: string | null },
  actor: string,
) {
  requireId(projectId, "Proyecto");
  return inTransaction(async (client) => {
    const { rows } = await client.query<MediaItem>(
      `INSERT INTO public.project_media (project_id, kind, width, height, bytes, thumb, original_name, original_size,
         caption, credit, municipality_id, activity_id, post_id, uploaded_by,
         sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,
         COALESCE((SELECT max(sort_order) + 1 FROM public.project_media WHERE project_id = $1 AND post_id IS NOT DISTINCT FROM $13), 0))
       RETURNING ${mediaFields}`,
      [projectId, meta.kind, image.width, image.height, image.bytes, image.thumb, meta.original_name, meta.original_size,
        meta.caption, meta.credit, meta.municipality_id, meta.activity_id, meta.post_id, actor],
    );
    await audit(client, "project_media_uploaded", "project_media", rows[0].id, actor);
    return rows[0];
  });
}

export function updateMediaMeta(projectId: string, id: string, meta: { caption: string | null; credit: string | null;
  municipality_id: string | null; activity_id: string | null; post_id: string | null; sort_order: number; published: boolean;
  english?: { caption_en: string | null } }, actor: string) {
  requireId(projectId, "Proyecto");
  requireId(id, "Imagen");
  return inTransaction(async (client) => {
    const { rows } = await client.query<MediaItem>(
      `UPDATE public.project_media SET (caption, credit, municipality_id, activity_id, post_id, sort_order, published) =
       ($1,$2,$3,$4,$5,$6,$7) WHERE id = $8 AND project_id = $9 RETURNING ${mediaFields}`,
      [meta.caption, meta.credit, meta.municipality_id, meta.activity_id, meta.post_id, meta.sort_order, meta.published, id, projectId],
    );
    if (!rows[0]) throw new ProjectError("Imagen no encontrada.", 404);
    if (meta.english) await saveEnglish(client, "project_media", id, meta.english);
    await audit(client, "project_media_updated", "project_media", id, actor);
    return { ...rows[0], ...(meta.english ?? {}) };
  });
}

export async function getMediaBinary(id: string, size: "full" | "thumb") {
  if (!isUuid(id)) return null;
  return queryOne<{ data: Buffer; mime: string; created_at: string }>(
    `SELECT ${size === "thumb" ? "thumb" : "bytes"} AS data, mime, created_at FROM public.project_media WHERE id = $1`,
    [id],
  );
}

/* ─────────── Indicadores (solo datos registrados y validados) ─────────── */

export interface ProjectStats {
  municipalities_visited: number;
  activities_done: number;
  activities_scheduled: number;
  artists: number | null;
  attendees: number | null;
  photos: number;
  posts: number;
}

export async function getProjectStats(projectId: string): Promise<ProjectStats> {
  const row = await queryOne<ProjectStats>(
    `SELECT
       (SELECT count(DISTINCT municipality_id)::int FROM public.project_activities WHERE project_id = $1 AND status = 'done' AND published) AS municipalities_visited,
       (SELECT count(*)::int FROM public.project_activities WHERE project_id = $1 AND status = 'done' AND published) AS activities_done,
       (SELECT count(*)::int FROM public.project_activities WHERE project_id = $1 AND status IN ('scheduled', 'rescheduled')
          AND activity_date >= (now() AT TIME ZONE 'America/Tegucigalpa')::date AND published) AS activities_scheduled,
       (SELECT sum(artists)::int FROM public.project_activities WHERE project_id = $1 AND status = 'done' AND published) AS artists,
       (SELECT sum(attendees)::int FROM public.project_activities WHERE project_id = $1 AND status = 'done' AND published) AS attendees,
       (SELECT count(*)::int FROM public.project_media WHERE project_id = $1 AND kind = 'photo' AND published) AS photos,
       (SELECT count(*)::int FROM public.project_posts WHERE project_id = $1 AND status = 'published' AND published_at <= now()) AS posts`,
    [projectId],
  );
  return row!;
}
