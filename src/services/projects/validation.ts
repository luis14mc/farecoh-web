/**
 * Validación pura (sin base de datos) de proyectos, agenda, noticias, agrupaciones y municipios.
 * Importable desde tests con node --test.
 */

export class ProjectError extends Error {
  readonly status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export const ACTIVITY_STATUSES = ["scheduled", "done", "rescheduled", "cancelled"] as const;
export type ActivityStatus = (typeof ACTIVITY_STATUSES)[number];
export const ACTIVITY_STATUS_LABELS: Record<ActivityStatus, string> = {
  scheduled: "Próxima",
  done: "Realizada",
  rescheduled: "Reprogramada",
  cancelled: "Cancelada",
};
export const ACTIVITY_STATUS_LABELS_EN: Record<ActivityStatus, string> = {
  scheduled: "Upcoming",
  done: "Completed",
  rescheduled: "Rescheduled",
  cancelled: "Cancelled",
};

export const POST_CATEGORIES = ["news", "performance", "coverage", "statement", "impact"] as const;
export type PostCategory = (typeof POST_CATEGORIES)[number];
export const POST_CATEGORY_LABELS: Record<PostCategory, string> = {
  news: "Noticias",
  performance: "Presentaciones musicales",
  coverage: "Cobertura de actividades",
  statement: "Comunicados",
  impact: "Impacto cultural",
};
export const POST_CATEGORY_LABELS_EN: Record<PostCategory, string> = {
  news: "News",
  performance: "Musical performances",
  coverage: "Event coverage",
  statement: "Statements",
  impact: "Cultural impact",
};

/** Etiquetas de categoría según idioma del sitio público. */
export const postCategoryLabels = (lang: "es" | "en") => (lang === "en" ? POST_CATEGORY_LABELS_EN : POST_CATEGORY_LABELS);

export const PUBLISH_STATUSES = ["draft", "published"] as const;
export type PublishStatus = (typeof PUBLISH_STATUSES)[number];

export const SOCIAL_NETWORKS = ["facebook", "instagram", "tiktok", "youtube", "x", "otro"] as const;
export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number];

const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

export function toSlug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 90)
    .replace(/-$/, "");
}

type Input = Record<string, unknown>;

class Reader {
  private readonly input: Input;
  constructor(input: Input) {
    this.input = input;
  }

  text(key: string, label: string, { required = false, max = 500 } = {}): string | null {
    const value = this.input[key];
    if (value == null || value === "") {
      if (required) throw new ProjectError(`${label} es obligatorio.`);
      return null;
    }
    if (typeof value !== "string") throw new ProjectError(`${label} no es válido.`);
    const trimmed = value.trim();
    if (!trimmed) {
      if (required) throw new ProjectError(`${label} es obligatorio.`);
      return null;
    }
    if (trimmed.length > max) throw new ProjectError(`${label} supera ${max} caracteres.`);
    return trimmed;
  }

  date(key: string, label: string, { required = false } = {}): string | null {
    const value = this.text(key, label, { required, max: 10 });
    if (value == null) return null;
    const parsed = new Date(`${value}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(+parsed) || parsed.toISOString().slice(0, 10) !== value) {
      throw new ProjectError(`${label}: ingresa una fecha válida.`);
    }
    return value;
  }

  bool(key: string, fallback: boolean): boolean {
    const value = this.input[key];
    if (value == null) return fallback;
    if (typeof value !== "boolean") throw new ProjectError(`Campo inválido: ${key}.`);
    return value;
  }

  int(key: string, label: string): number | null {
    const value = this.input[key];
    if (value == null || value === "") return null;
    const number = typeof value === "string" ? Number(value) : value;
    if (typeof number !== "number" || !Number.isInteger(number) || number < 0 || number > 10_000_000) {
      throw new ProjectError(`${label} debe ser un número entero mayor o igual a cero.`);
    }
    return number;
  }

  uuid(key: string, label: string, { required = false } = {}): string | null {
    const value = this.input[key];
    if (value == null || value === "") {
      if (required) throw new ProjectError(`${label} es obligatorio.`);
      return null;
    }
    if (!isUuid(value)) throw new ProjectError(`${label} no es válido.`);
    return value;
  }

  oneOf<T extends string>(key: string, label: string, options: readonly T[], fallback: T): T {
    const value = this.input[key];
    if (value == null || value === "") return fallback;
    if (typeof value !== "string" || !options.includes(value as T)) throw new ProjectError(`${label} no es válido.`);
    return value as T;
  }

  slug(key: string, source: string): string {
    const raw = this.text(key, "La dirección web (slug)", { max: 90 });
    const slug = raw ?? toSlug(source);
    if (!slug || !SLUG.test(slug)) {
      throw new ProjectError("La dirección web solo admite minúsculas, números y guiones.");
    }
    return slug;
  }

  url(key: string, label: string, { allowRelative = false } = {}): string | null {
    const value = this.text(key, label, { max: 600 });
    if (value == null) return null;
    if (allowRelative && /^\/(?!\/)[^\s]*$/.test(value)) return value;
    try {
      const parsed = new URL(value);
      if (parsed.protocol !== "https:") throw new Error();
      return parsed.toString();
    } catch {
      throw new ProjectError(`${label} debe ser un enlace que empiece con https://`);
    }
  }
}

export function validateProject(input: Input) {
  const r = new Reader(input);
  const title = r.text("title", "El título", { required: true, max: 160 })!;
  const period_start = r.date("period_start", "La fecha de inicio");
  const period_end = r.date("period_end", "La fecha de cierre");
  if (period_start && period_end && period_end < period_start) {
    throw new ProjectError("La fecha de cierre no puede ser anterior a la de inicio.");
  }
  const partners = Array.isArray(input.partners) ? input.partners : input.partners == null ? [] : null;
  if (!partners) throw new ProjectError("Las instituciones no son válidas.");
  if (partners.length > 12) throw new ProjectError("Máximo 12 instituciones.");
  return {
    title,
    slug: r.slug("slug", title),
    tagline: r.text("tagline", "El lema", { max: 160 }),
    summary: r.text("summary", "La descripción breve", { max: 600 }),
    body_md: r.text("body_md", "El contenido", { max: 40_000 }),
    period_start,
    period_end,
    region: r.text("region", "La región", { max: 120 }),
    planned_scope: r.text("planned_scope", "El alcance previsto", { max: 200 }),
    cover_media_id: r.uuid("cover_media_id", "La imagen principal"),
    partners: partners.map((item, index) => {
      if (!item || typeof item !== "object") throw new ProjectError(`Institución ${index + 1} no es válida.`);
      const pr = new Reader(item as Input);
      return {
        name: pr.text("name", `Nombre de la institución ${index + 1}`, { required: true, max: 120 })!,
        media_id: pr.uuid("media_id", `Logo de la institución ${index + 1}`),
        url: pr.url("url", `Enlace de la institución ${index + 1}`, { allowRelative: true }),
      };
    }),
    status: r.oneOf("status", "El estado", PUBLISH_STATUSES, "draft"),
    featured: r.bool("featured", false),
    english: {
      title_en: r.text("title_en", "El título en inglés", { max: 160 }),
      tagline_en: r.text("tagline_en", "El lema en inglés", { max: 160 }),
      summary_en: r.text("summary_en", "La descripción breve en inglés", { max: 600 }),
      body_md_en: r.text("body_md_en", "El contenido en inglés", { max: 40_000 }),
      region_en: r.text("region_en", "La región en inglés", { max: 120 }),
    },
  };
}
export type ProjectInput = ReturnType<typeof validateProject>;

export function validateGroup(input: Input) {
  const r = new Reader(input);
  const name = r.text("name", "El nombre", { required: true, max: 120 })!;
  return {
    name,
    slug: r.slug("slug", name),
    description: r.text("description", "La descripción", { max: 2000 }),
    photo_media_id: r.uuid("photo_media_id", "La fotografía"),
    members_count: r.int("members_count", "La cantidad de integrantes"),
    sort_order: r.int("sort_order", "El orden") ?? 0,
    english: {
      name_en: r.text("name_en", "El nombre en inglés", { max: 120 }),
      description_en: r.text("description_en", "La descripción en inglés", { max: 2000 }),
    },
  };
}
export type GroupInput = ReturnType<typeof validateGroup>;

export function validateMunicipality(input: Input) {
  const r = new Reader(input);
  const name = r.text("name", "El nombre", { required: true, max: 120 })!;
  const coord = (key: string, label: string, limit: number) => {
    const value = input[key];
    if (value == null || value === "") return null;
    const number = Number(value);
    if (!Number.isFinite(number) || Math.abs(number) > limit) throw new ProjectError(`${label} no es válida.`);
    return number;
  };
  return {
    name,
    slug: r.slug("slug", name),
    department: r.text("department", "El departamento", { max: 120 }) ?? "Francisco Morazán",
    description: r.text("description", "La descripción", { max: 2000 }),
    photo_media_id: r.uuid("photo_media_id", "La fotografía"),
    latitude: coord("latitude", "La latitud", 90),
    longitude: coord("longitude", "La longitud", 180),
    confirmed: r.bool("confirmed", true),
    english: {
      description_en: r.text("description_en", "La descripción en inglés", { max: 2000 }),
    },
  };
}
export type MunicipalityInput = ReturnType<typeof validateMunicipality>;

export function validateActivity(input: Input) {
  const r = new Reader(input);
  const status = r.oneOf("status", "El estado", ACTIVITY_STATUSES, "scheduled");
  const attendees = r.int("attendees", "Las personas asistentes");
  const artists = r.int("artists", "Los artistas participantes");
  if (status !== "done" && (attendees != null || artists != null)) {
    throw new ProjectError("Solo registra asistentes y artistas cuando la actividad esté marcada como realizada.");
  }
  const maps = r.url("maps_url", "La ubicación de Google Maps");
  return {
    municipality_id: r.uuid("municipality_id", "El municipio", { required: true })!,
    group_id: r.uuid("group_id", "La agrupación"),
    title: r.text("title", "El título", { max: 160 }),
    activity_date: r.date("activity_date", "La fecha", { required: true })!,
    activity_time: r.text("activity_time", "La hora", { max: 40 }),
    venue: r.text("venue", "El lugar", { max: 160 }),
    maps_url: maps,
    status,
    notes: r.text("notes", "Las notas", { max: 1000 }),
    invitation_media_id: r.uuid("invitation_media_id", "El arte de invitación"),
    attendees,
    artists,
    published: r.bool("published", true),
    english: {
      title_en: r.text("title_en", "El título en inglés", { max: 160 }),
      notes_en: r.text("notes_en", "Las notas en inglés", { max: 1000 }),
    },
  };
}
export type ActivityInput = ReturnType<typeof validateActivity>;

export function validatePost(input: Input) {
  const r = new Reader(input);
  const title = r.text("title", "El título", { required: true, max: 180 })!;
  const status = r.oneOf("status", "El estado", PUBLISH_STATUSES, "draft");
  const body_md = r.text("body_md", "El contenido", { max: 60_000 }) ?? "";
  if (status === "published" && body_md.length < 40) {
    throw new ProjectError("Para publicar, el contenido debe tener al menos 40 caracteres.");
  }
  if (status === "published" && /\[(completar|pendiente|por completar)\b/i.test(body_md)) {
    throw new ProjectError("La nota todavía tiene texto marcado «[Completar…]». Complétalo o quítalo antes de publicar.");
  }
  if (status === "published" && /\[(completar|pendiente|por completar|complete|pending)\b/i.test(String(input.body_md_en ?? ""))) {
    throw new ProjectError("La versión en inglés todavía tiene texto marcado «[Completar…]». Complétalo o quítalo antes de publicar.");
  }
  const links = Array.isArray(input.social_links) ? input.social_links : input.social_links == null ? [] : null;
  if (!links || links.length > 10) throw new ProjectError("Los enlaces a redes no son válidos.");
  return {
    title,
    slug: r.slug("slug", title),
    summary: r.text("summary", "El resumen", { max: 400 }),
    body_md,
    category: r.oneOf("category", "La categoría", POST_CATEGORIES, "news"),
    cover_media_id: r.uuid("cover_media_id", "La imagen de portada"),
    municipality_id: r.uuid("municipality_id", "El municipio"),
    activity_id: r.uuid("activity_id", "La actividad"),
    activity_date: r.date("activity_date", "La fecha de la actividad"),
    author: r.text("author", "El autor", { max: 120 }) ?? "Comunicaciones FARECOH",
    social_links: links.map((item, index) => {
      if (!item || typeof item !== "object") throw new ProjectError(`Enlace ${index + 1} no es válido.`);
      const lr = new Reader(item as Input);
      return {
        network: lr.oneOf("network", `Red del enlace ${index + 1}`, SOCIAL_NETWORKS, "otro"),
        url: lr.url("url", `Enlace ${index + 1}`) ?? (() => { throw new ProjectError(`Enlace ${index + 1} está vacío.`); })(),
      };
    }),
    status,
    pinned: input.pinned === true,
    published_at: r.date("published_at", "La fecha de publicación"),
    english: {
      title_en: r.text("title_en", "El título en inglés", { max: 180 }),
      summary_en: r.text("summary_en", "El resumen en inglés", { max: 400 }),
      body_md_en: r.text("body_md_en", "El contenido en inglés", { max: 60_000 }),
    },
  };
}
export type PostInput = ReturnType<typeof validatePost>;

export function validateMediaMeta(input: Input) {
  const r = new Reader(input);
  return {
    caption: r.text("caption", "La descripción", { max: 300 }),
    credit: r.text("credit", "El crédito", { max: 120 }),
    municipality_id: r.uuid("municipality_id", "El municipio"),
    activity_id: r.uuid("activity_id", "La actividad"),
    post_id: r.uuid("post_id", "La noticia"),
    sort_order: r.int("sort_order", "El orden") ?? 0,
    published: r.bool("published", true),
    english: {
      caption_en: r.text("caption_en", "La descripción en inglés", { max: 300 }),
    },
  };
}

/** Estado público de una actividad: si ya pasó y nadie la confirmó, no se afirma nada. */
export function publicActivityState(status: ActivityStatus, date: string, today: string, lang: "es" | "en" = "es") {
  if (status === "scheduled" && date < today) return { key: "pending", label: lang === "en" ? "To be confirmed" : "Por confirmar" } as const;
  return { key: status, label: (lang === "en" ? ACTIVITY_STATUS_LABELS_EN : ACTIVITY_STATUS_LABELS)[status] } as const;
}
