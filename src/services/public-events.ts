import { getEventBySlug, listEvents, type ManagedEvent } from "./events";

export function listPublicEvents() {
  return listEvents().catch(() => []);
}

export async function getPublicEvent(slug: string) {
  const event = await getEventBySlug(slug).catch(() => null);
  return event?.published ? event : null;
}

export function eventDateLabel(date: string, lang: "es" | "en" = "es") {
  return new Intl.DateTimeFormat(lang === "en" ? "en-US" : "es-HN", { dateStyle: "long", timeZone: "UTC" })
    .format(new Date(date));
}

export function salesAreOpen(event: ManagedEvent) {
  return event.published && event.sales_open && event.status === "active";
}

/** Evento con título, subtítulo y descripción en el idioma pedido (respaldo en español). */
export function localizeEvent<T extends { title: string; subtitle?: string | null; description?: string | null;
  title_en?: string | null; subtitle_en?: string | null; description_en?: string | null }>(event: T, lang: "es" | "en"): T {
  if (lang === "es") return event;
  const choose = (es: string | null | undefined, en: string | null | undefined) => (en && en.trim() ? en : es ?? null);
  return {
    ...event,
    title: choose(event.title, event.title_en) ?? event.title,
    subtitle: choose(event.subtitle, event.subtitle_en),
    description: choose(event.description, event.description_en),
  };
}
