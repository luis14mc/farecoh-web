/** Campos en inglés con respaldo en español para las páginas públicas (sin dependencias del servidor). */
type Lang = "es" | "en";

/* ─────────── Idioma: campos en inglés con respaldo en español ─────────── */

const choose = (lang: Lang, es: string | null, en: string | null | undefined) =>
  lang === "en" && en && en.trim() ? en : es;

/** Proyecto con los textos en el idioma pedido (si falta el inglés, queda el español). */
export function localizeProject<T extends { title: string; tagline: string | null; summary: string | null; body_md: string | null; region: string | null;
  title_en?: string | null; tagline_en?: string | null; summary_en?: string | null; body_md_en?: string | null; region_en?: string | null }>(project: T, lang: Lang): T {
  if (lang === "es") return project;
  return {
    ...project,
    title: choose(lang, project.title, project.title_en) ?? project.title,
    tagline: choose(lang, project.tagline, project.tagline_en),
    summary: choose(lang, project.summary, project.summary_en),
    body_md: choose(lang, project.body_md, project.body_md_en),
    region: choose(lang, project.region, project.region_en),
  };
}

/** Nota con título, resumen y contenido en el idioma pedido. */
export function localizePost<T extends { title: string; summary: string | null; body_md: string; author?: string;
  title_en?: string | null; summary_en?: string | null; body_md_en?: string | null }>(post: T, lang: Lang): T {
  if (lang === "es") return post;
  const author = post.author === "Comunicaciones FARECOH" ? "FARECOH Communications" : post.author;
  const body = choose(lang, post.body_md, post.body_md_en) ?? post.body_md;
  return {
    ...post,
    title: choose(lang, post.title, post.title_en) ?? post.title,
    // Si hay contenido en inglés pero no resumen, no mezclar con el resumen en español.
    summary: post.summary_en?.trim() ? post.summary_en : body !== post.body_md ? null : post.summary,
    body_md: body,
    ...(author !== undefined ? { author } : {}),
  };
}

/** Actividad con título y agrupación en el idioma pedido. */
export function localizeActivity<T extends { title: string | null; group_name: string | null; title_en?: string | null; group_name_en?: string | null }>(activity: T, lang: Lang): T {
  if (lang === "es") return activity;
  return { ...activity, title: choose(lang, activity.title, activity.title_en), group_name: choose(lang, activity.group_name, activity.group_name_en) };
}

/** Pie de foto en el idioma pedido. */
export const mediaCaption = (item: { caption: string | null; caption_en?: string | null }, lang: Lang) => choose(lang, item.caption, item.caption_en);
