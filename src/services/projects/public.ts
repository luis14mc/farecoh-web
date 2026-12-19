/** Utilidades de las páginas públicas del módulo de proyectos. */
import type { AstroGlobal } from "astro";
import { getStaffProfile } from "@/lib/auth";
import { canAccessRoute } from "@/lib/rbac";

export const TODAY_TZ = "America/Tegucigalpa";

export function todayIso(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TODAY_TZ }).format(new Date());
}

/** Vista previa de borradores: solo staff con acceso a /admin/projects y ?vista-previa=1. */
export async function canPreview(astro: AstroGlobal): Promise<boolean> {
  if (astro.url.searchParams.get("vista-previa") !== "1") return false;
  const profile = await getStaffProfile(astro as never).catch(() => null);
  return Boolean(profile && canAccessRoute(profile.role, "/admin/projects"));
}

type Lang = "es" | "en";
const LOCALE: Record<Lang, string> = { es: "es-HN", en: "en-US" };
const fmt = (lang: Lang, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE[lang], { timeZone: "UTC", ...options });

const at = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`);
export const formatLongDate = (iso: string, lang: Lang = "es") => {
  const text = fmt(lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(at(iso));
  return text.charAt(0).toUpperCase() + text.slice(1);
};
export const formatDate = (iso: string, lang: Lang = "es") => fmt(lang, { day: "numeric", month: "long", year: "numeric" }).format(at(iso));
export const dayOf = (iso: string) => String(Number(iso.slice(8, 10)));
export const monthOf = (iso: string, lang: Lang = "es") => fmt(lang, { month: "short" }).format(at(iso)).replace(".", "").toUpperCase();

export function formatPeriod(start: string | null, end: string | null, lang: Lang = "es"): string | null {
  if (!start && !end) return null;
  if (start && end) {
    const sameYear = start.slice(0, 4) === end.slice(0, 4);
    const from = fmt(lang, { day: "numeric", month: "long", ...(sameYear ? {} : { year: "numeric" }) }).format(at(start));
    return lang === "en" ? `From ${from} to ${formatDate(end, lang)}` : `Del ${from} al ${formatDate(end)}`;
  }
  if (lang === "en") return start ? `From ${formatDate(start, lang)}` : `Until ${formatDate(end!, lang)}`;
  return start ? `Desde el ${formatDate(start)}` : `Hasta el ${formatDate(end!)}`;
}

export function publishedDate(value: string | null, lang: Lang = "es"): string | null {
  if (!value) return null;
  return new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: "long", year: "numeric", timeZone: TODAY_TZ }).format(new Date(value));
}

export const mediaUrl = (id: string | null | undefined, size: "full" | "thumb" | "og" = "full") =>
  id ? `/media/${id}${size === "thumb" ? "?s=thumb" : size === "og" ? "?f=jpg" : ""}` : null;

export const projectPath = (slug: string, ...parts: string[]) =>
  ["/proyectos", slug, ...parts].filter(Boolean).join("/");

export { localizeActivity, localizePost, localizeProject, mediaCaption } from "./localize";
