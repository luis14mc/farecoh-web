/**
 * Idiomas del sitio público. Español es el idioma base (rutas sin prefijo);
 * inglés vive bajo /en/... y reutiliza las mismas páginas (ver middleware).
 */
export type Lang = "es" | "en";

export const LANGS: readonly Lang[] = ["es", "en"];

/** Rutas que nunca se traducen ni llevan prefijo de idioma. */
const UNLOCALIZED = /^\/(?:admin|api|media|_astro|_image|images|fonts|t\/|auth\/|health|sitemap|robots|favicon|apple-touch|site\.webmanifest)/;

export function langFromLocals(locals: App.Locals): Lang {
  return locals.lang === "en" ? "en" : "es";
}

/** Devuelve el texto en el idioma pedido. */
export function tr<T>(lang: Lang, es: T, en: T): T {
  return lang === "en" ? en : es;
}

/** Elige el campo en inglés si existe y no está vacío; si no, el español. */
export function pick(lang: Lang, es: string | null | undefined, en: string | null | undefined): string {
  if (lang === "en" && en && en.trim()) return en;
  return es ?? "";
}

export function isLocalizable(path: string): boolean {
  return path.startsWith("/") && !path.startsWith("//") && !UNLOCALIZED.test(path) && !/\.[a-z0-9]{2,5}(?:[?#]|$)/i.test(path);
}

/** Antepone /en a una ruta interna del sitio público. */
export function localizePath(path: string, lang: Lang): string {
  if (lang === "es" || !isLocalizable(path)) return path;
  if (path === "/en" || path.startsWith("/en/") || path.startsWith("/en?") || path.startsWith("/en#")) return path;
  return path === "/" ? "/en" : `/en${path}`;
}

/** Quita el prefijo /en de una ruta. */
export function stripLangPrefix(path: string): string {
  if (path === "/en" || path === "/en/") return "/";
  return path.startsWith("/en/") ? path.slice(3) : path;
}

/** Ruta equivalente en el otro idioma (para el switch y hreflang). */
export function pathFor(basePath: string, lang: Lang): string {
  return lang === "en" ? (basePath === "/" ? "/en" : `/en${basePath}`) : basePath;
}

/** Formato de fechas por idioma (zona horaria de Honduras). */
export const DATE_LOCALE: Record<Lang, string> = { es: "es-HN", en: "en-US" };
export const HTML_LANG: Record<Lang, string> = { es: "es-419", en: "en" };

/**
 * Reescribe los enlaces internos de una página en inglés para que apunten a /en/...
 * (href y action de anclas y formularios del sitio público).
 */
export function localizeHtml(html: string): string {
  // Solo etiquetas <a> y <form>; las marcadas con data-keep-href (switch de idioma, hreflang) no se tocan.
  return html.replace(/<(?:a|form)\b[^>]*>/gi, (tag) => {
    if (tag.includes("data-keep-href")) return tag;
    return tag.replace(/(\s(?:href|action)=)(["'])(\/[^"'#?]*)([^"']*)\2/g, (match, attr, quote, path, rest) => {
      if (!isLocalizable(path)) return match;
      return `${attr}${quote}${localizePath(path, "en")}${rest}${quote}`;
    });
  });
}
