/**
 * Traducción al inglés del contenido ya cargado (proyecto Navidad de Paz, sus notas,
 * agenda, agrupaciones, pies de foto y el evento de ejemplo). Solo llena campos *_en vacíos:
 * nunca sobrescribe lo que el equipo haya escrito en el admin.
 */
const PROJECT = "navidad-de-paz-arte-y-esperanza";
export const ENGLISH_CLOSING = `## Art brings us together this Christmas

Christmas of Peace, Art and Hope is a cultural initiative by FARECOH in collaboration with Honduras' Ministry of Cultures, Arts and Heritage of the Peoples (SECAPPH), bringing musical performances to municipalities in Francisco Morazán during the Christmas season.

See the [upcoming performances](/proyectos/navidad-de-paz-arte-y-esperanza/agenda) on the project schedule.`;

export const PROJECT_EN = {
  title_en: "Christmas of Peace, Art and Hope",
  tagline_en: "Art brings us together this Christmas.",
  summary_en:
    "A cultural initiative by FARECOH, in collaboration with Honduras' Ministry of Cultures, Arts and Heritage of the Peoples (SECAPPH), bringing music and art to Honduran communities during the Christmas season.",
  region_en: "Francisco Morazán",
  body_md_en: `## Purpose

**Christmas of Peace, Art and Hope** seeks to bring music and art to Honduran communities during the Christmas season, encouraging family time, access to culture and a stronger national artistic identity.

## Access to culture

Taking musical performances to the municipalities lets more families enjoy the arts in their own communities, in public spaces open to all ages.

## Communities and collaboration

The project is carried out by FARECOH in collaboration with SECAPPH, together with the institutional programs **Somos Cultura** and **Navidad en mi Pueblo**, and with the participation of the host communities in each municipality.`,
};

export const GROUPS_EN: Record<string, { name_en: string; description_en?: string }> = {
  "big-band": { name_en: "Big Band" },
  "arpas-en-armonia": { name_en: "Arpas en Armonía", description_en: "Harp ensemble." },
  "grupo-de-rock": { name_en: "Rock Band" },
  "trio-jazz-latin-jazz": { name_en: "Jazz Trio" },
  "latin-band": { name_en: "Latin Band" },
};

export const ACTIVITY_TITLES_EN: Record<string, string> = {
  "Inauguración Villa Navideña Chiminike": "Chiminike Christmas Village opening",
};

export const POSTS_EN: Record<string, { title_en: string; summary_en: string; body_md_en: string }> = {
  "musica-en-vivo-en-la-plaza-de-santa-lucia": {
    title_en: "Live music in the Santa Lucía town square",
    summary_en:
      "On Friday, November 27, Christmas of Peace, Art and Hope brought a musical performance to the park square in Santa Lucía, Francisco Morazán.",
    body_md_en: `On Friday, November 27, the **Christmas of Peace, Art and Hope** project arrived at the park square in Santa Lucía, Francisco Morazán, with a live musical performance for local families.

Surrounded by the square's Christmas lights, the campaign's **Jazz Trio** played a repertoire with vocals, electric guitar, bass and drums. Municipal authorities and representatives of the initiative took part and shared a few words with the audience.

${ENGLISH_CLOSING}`,
  },
  "navidad-de-paz-arte-y-esperanza-llega-a-valle-de-angeles": {
    title_en: "Christmas of Peace, Art and Hope arrives in Valle de Ángeles",
    summary_en:
      "On Tuesday, December 1, the campaign's musicians gave a live performance for families in Valle de Ángeles, Francisco Morazán.",
    body_md_en: `On Tuesday, December 1, the **Christmas of Peace, Art and Hope** project brought its music to Valle de Ángeles, Francisco Morazán, with a live performance open to local families.

On the covered stage, the campaign's **Jazz Trio**, wearing project T-shirts, played a repertoire with vocals, electric guitar, bass and drums, next to the initiative's official banner.

${ENGLISH_CLOSING}`,
  },
  "inauguracion-de-navidad-de-paz-arte-y-esperanza-en-chiminike": {
    title_en: "Christmas of Peace, Art and Hope opens at Chiminike",
    summary_en:
      "On Friday, November 20 at 6:00 p.m., Christmas of Peace, Art and Hope opened its season with a Latin Band performance at Chiminike, Tegucigalpa.",
    body_md_en: `On Friday, November 20, at 6:00 p.m., **Christmas of Peace, Art and Hope** launched its tour with a musical performance at Chiminike, Tegucigalpa.

The young musicians of the **Latin Band** played a Christmas repertoire with saxophones, flute, brass and a lead vocalist, before a crowd of families that filled the venue. Afterwards, many stayed to take photos with the Christmas decorations.

${ENGLISH_CLOSING}`,
  },
};

export const CAPTIONS_EN: Record<string, string> = {
  "Arte oficial de invitación": "Official invitation artwork",
  "Batería con la decoración navideña de la plaza al fondo.": "Drums with the square's Christmas decorations in the background.",
  "Cierre de la actividad en Santa Lucía.": "Closing of the event in Santa Lucía.",
  "El bajo eléctrico antes de la presentación.": "The electric bass before the performance.",
  "El bajo eléctrico, parte de la base rítmica del grupo.": "The electric bass, part of the group's rhythm section.",
  "Familias disfrutando de la Villa Navideña.": "Families enjoying the Christmas Village.",
  "Familias en el público durante la inauguración.": "Families in the audience during the opening.",
  "Fotografía de grupo al cierre de la presentación.": "Group photo at the end of the performance.",
  "Guitarra eléctrica en el escenario.": "Electric guitar on stage.",
  "Guitarra eléctrica en la presentación.": "Electric guitar during the performance.",
  "Interpretación en vivo frente al público.": "Live performance in front of the audience.",
  "La Latin Band durante la inauguración en Chiminike.": "The Latin Band during the opening at Chiminike.",
  "La batería marcando el ritmo.": "The drums keeping the beat.",
  "La cantante durante el repertorio navideño.": "The singer during the Christmas repertoire.",
  "La cantante tras la presentación.": "The singer after the performance.",
  "La sección de saxofones en plena interpretación.": "The saxophone section in full swing.",
  "La voz principal durante la presentación.": "The lead vocalist during the performance.",
  "La voz solista frente al micrófono.": "The lead vocalist at the microphone.",
  "Los músicos de la campaña al cierre de la actividad.": "The campaign's musicians at the end of the event.",
  "Los músicos junto a autoridades municipales.": "The musicians with municipal authorities.",
  "Músico en el bajo eléctrico.": "Musician on electric bass.",
  "Palabras durante el acto en Santa Lucía.": "Remarks during the event in Santa Lucía.",
  "Participación de autoridades municipales.": "Municipal authorities taking part.",
  "Plaza navideña junto a una iglesia colonial": "Christmas square next to a colonial church",
  "Presentación en Valle de Ángeles, con el banner del proyecto junto al escenario.": "Performance in Valle de Ángeles, with the project banner next to the stage.",
  "Presentación musical en la Plaza del parque de Santa Lucía.": "Musical performance at the park square in Santa Lucía.",
  "Una familia junto a la decoración navideña.": "A family next to the Christmas decorations.",
};

export const EVENTS_EN: Record<string, { title_en: string; subtitle_en?: string; description_en?: string }> = {
  "pink-floyd": { title_en: "Pink Floyd Tribute", description_en: "A symphonic tribute concert to Pink Floyd by FARECOH." },
};

export async function applyEnglishContent(client: import("pg").PoolClient) {
  const project = await client.query<{ id: string }>("SELECT id FROM public.projects WHERE slug = $1", [PROJECT]);
  const projectId = project.rows[0]?.id;
  if (projectId) {
    await client.query(
      `UPDATE public.projects SET
         title_en = COALESCE(title_en, $2), tagline_en = COALESCE(tagline_en, $3), summary_en = COALESCE(summary_en, $4),
         region_en = COALESCE(region_en, $5), body_md_en = COALESCE(body_md_en, $6)
       WHERE id = $1`,
      [projectId, PROJECT_EN.title_en, PROJECT_EN.tagline_en, PROJECT_EN.summary_en, PROJECT_EN.region_en, PROJECT_EN.body_md_en],
    );
    for (const [slug, g] of Object.entries(GROUPS_EN)) {
      await client.query(
        `UPDATE public.project_groups SET name_en = COALESCE(name_en, $3), description_en = COALESCE(description_en, $4)
         WHERE project_id = $1 AND slug = $2`,
        [projectId, slug, g.name_en, g.description_en ?? null],
      );
    }
    for (const [title, en] of Object.entries(ACTIVITY_TITLES_EN)) {
      await client.query(
        "UPDATE public.project_activities SET title_en = COALESCE(title_en, $3) WHERE project_id = $1 AND title = $2",
        [projectId, title, en],
      );
    }
    for (const [slug, p] of Object.entries(POSTS_EN)) {
      await client.query(
        `UPDATE public.project_posts SET title_en = COALESCE(title_en, $3), summary_en = COALESCE(summary_en, $4),
           body_md_en = COALESCE(body_md_en, $5) WHERE project_id = $1 AND slug = $2`,
        [projectId, slug, p.title_en, p.summary_en, p.body_md_en],
      );
    }
    for (const [caption, en] of Object.entries(CAPTIONS_EN)) {
      await client.query(
        "UPDATE public.project_media SET caption_en = COALESCE(caption_en, $3) WHERE project_id = $1 AND caption = $2",
        [projectId, caption, en],
      );
    }
  }
  for (const [slug, e] of Object.entries(EVENTS_EN)) {
    await client.query(
      `UPDATE public.events SET title_en = COALESCE(title_en, $2), subtitle_en = COALESCE(subtitle_en, $3),
         description_en = COALESCE(description_en, $4) WHERE slug = $1`,
      [slug, e.title_en, e.subtitle_en ?? null, e.description_en ?? null],
    );
  }
}
