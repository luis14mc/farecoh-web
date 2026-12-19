/** Contenido institucional según idioma (español base, inglés en farecoh.en.ts). */
import * as es from "./farecoh";
import * as en from "./farecoh.en";
import type { Lang } from "@/i18n";

export function getFarecoh(lang: Lang) {
  const source = lang === "en" ? en : es;
  return {
    FARECOH_METADATA: source.FARECOH_METADATA,
    FARECOH_NARRATIVE: source.FARECOH_NARRATIVE,
    FARECOH_CONTEXT: source.FARECOH_CONTEXT,
    FARECOH_PROGRAMS: source.FARECOH_PROGRAMS,
    FARECOH_IMPACT: source.FARECOH_IMPACT,
    FARECOH_METHODOLOGY: source.FARECOH_METHODOLOGY,
    FARECOH_WHY_SUPPORT: source.FARECOH_WHY_SUPPORT,
    FARECOH_HISTORY: source.FARECOH_HISTORY,
    FARECOH_IMPORTANCE: source.FARECOH_IMPORTANCE,
    FARECOH_CONCERTS: source.FARECOH_CONCERTS,
    FARECOH_MOBILITY: source.FARECOH_MOBILITY,
    FARECOH_BOARD: source.FARECOH_BOARD,
    FARECOH_PARTNERS: source.FARECOH_PARTNERS,
    FARECOH_CONTACT: source.FARECOH_CONTACT,
    INSTITUTIONAL_NAV: source.INSTITUTIONAL_NAV,
    INSTITUTIONAL_STATS: source.INSTITUTIONAL_STATS,
    FARECOH_DATA: source.FARECOH_DATA,
  };
}
