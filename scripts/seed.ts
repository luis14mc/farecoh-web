import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { hashPassword } from "../src/lib/auth.ts";
import { getDbPool } from "../src/lib/db.ts";
import { processImage } from "../src/services/projects/image.ts";
import { applyEnglishContent, ENGLISH_CLOSING } from "./english-content.ts";

const PROJECT_SLUG = "navidad-de-paz-arte-y-esperanza";
const AGENDA_LINK = `Consulta las [próximas presentaciones](/proyectos/${PROJECT_SLUG}/agenda) en la agenda del proyecto.`;
const ABOUT = "Navidad de Paz, Arte y Esperanza es una iniciativa cultural de FARECOH en colaboración con la Secretaría de las Culturas, las Artes y los Patrimonios de los Pueblos de Honduras (SECAPPH), que lleva presentaciones musicales a municipios de Francisco Morazán durante la temporada navideña.";
const TODO = "[Completar antes de publicar: repertorio interpretado, nombre de la agrupación y de sus integrantes, cifras de asistencia validadas y declaraciones con nombre y cargo.]";

interface Coverage {
  municipality: string;
  date: string;
  folder: string;
  slug: string;
  title: string;
  summary: string;
  paragraphs: string[];
}

/** Coberturas con registro fotográfico. Solo datos confirmados; lo demás queda marcado para completar. */
const COVERAGE = {
  santaLucia: {
    municipality: "santa-lucia",
    date: "2026-11-27",
    folder: "santa-lucia",
    slug: "musica-en-vivo-en-la-plaza-de-santa-lucia",
    title: "Música en vivo en la plaza de Santa Lucía",
    summary: "El viernes 27 de noviembre, Navidad de Paz, Arte y Esperanza llevó una presentación musical a la Plaza del parque de Santa Lucía, Francisco Morazán.",
    paragraphs: [
      "El viernes 27 de noviembre, el proyecto **Navidad de Paz, Arte y Esperanza** llegó a la Plaza del parque de Santa Lucía, Francisco Morazán, con una presentación musical en vivo para las familias del municipio.",
      "Entre la iluminación navideña de la plaza, los músicos interpretaron un repertorio con voz, guitarra eléctrica, bajo y batería. La actividad contó con la participación de autoridades municipales y de representantes de la iniciativa, que compartieron unas palabras con el público.",
    ],
  },
  valleDeAngeles: {
    municipality: "valle-de-angeles",
    date: "2026-12-01",
    folder: "valle-de-angeles",
    slug: "navidad-de-paz-arte-y-esperanza-llega-a-valle-de-angeles",
    title: "Navidad de Paz, Arte y Esperanza llega a Valle de Ángeles",
    summary: "El martes 1 de diciembre, los músicos de la campaña ofrecieron una presentación en vivo para las familias de Valle de Ángeles, Francisco Morazán.",
    paragraphs: [
      "El martes 1 de diciembre, el proyecto **Navidad de Paz, Arte y Esperanza** llevó su música a Valle de Ángeles, Francisco Morazán, con una presentación en vivo abierta a las familias del municipio.",
      "Bajo el escenario techado, los músicos de la campaña —identificados con camisetas del proyecto— interpretaron un repertorio con voz, guitarra eléctrica, bajo y batería, acompañados por el banner oficial de la iniciativa.",
    ],
  },
  chiminike: {
    municipality: "distrito-central",
    date: "2026-11-20",
    folder: "chiminike",
    slug: "inauguracion-de-navidad-de-paz-arte-y-esperanza-en-chiminike",
    title: "Inauguración de Navidad de Paz, Arte y Esperanza en Chiminike",
    summary: "El viernes 20 de noviembre a las 6:00 p. m., Navidad de Paz, Arte y Esperanza abrió su temporada con una presentación musical en Chiminike, Tegucigalpa.",
    paragraphs: [
      "El viernes 20 de noviembre, a las 6:00 p. m., **Navidad de Paz, Arte y Esperanza** inauguró su recorrido con una presentación musical en Chiminike, Tegucigalpa.",
      "Jóvenes músicos interpretaron un repertorio navideño con saxofones, flauta, metales y voz solista, ante un público de familias que llenó el espacio. Al terminar, muchas aprovecharon la decoración navideña para tomarse fotografías.",
    ],
  },
  santaAna: {
    municipality: "santa-ana",
    date: "2026-12-07",
    folder: "santa-ana",
    slug: "la-big-band-llena-de-musica-el-parque-central-de-santa-ana",
    title: "La Big Band llena de música el parque central de Santa Ana",
    summary: "El lunes 7 de diciembre a las 6:30 p. m., Navidad de Paz, Arte y Esperanza llegó al parque central de Santa Ana, Francisco Morazán, con una presentación de la Big Band.",
    paragraphs: [
      "El lunes 7 de diciembre, a las 6:30 p. m., **Navidad de Paz, Arte y Esperanza** llegó al parque central de Santa Ana, Francisco Morazán, con una presentación musical abierta a las familias del municipio.",
      "Los jóvenes músicos de la **Big Band** interpretaron un repertorio navideño con saxofones, clarinete, flautas, trompeta y voz solista, en un escenario rodeado por la decoración de **Navidad en mi Pueblo**. Familias completas se acercaron a escuchar y a grabar la presentación.",
    ],
  },
  sabanagrande: {
    municipality: "sabanagrande",
    date: "2026-12-10",
    folder: "sabanagrande",
    slug: "la-big-band-ilumina-la-plaza-central-de-sabanagrande",
    title: "La Big Band ilumina la Plaza Central de Sabanagrande",
    summary: "El jueves 10 de diciembre a las 7:00 p. m., Navidad de Paz, Arte y Esperanza llevó la música de la Big Band a la Plaza Central de Sabanagrande, Francisco Morazán.",
    paragraphs: [
      "El jueves 10 de diciembre, a las 7:00 p. m., **Navidad de Paz, Arte y Esperanza** llegó a la Plaza Central de Sabanagrande, Francisco Morazán, con una presentación musical abierta a las familias del municipio.",
      "Bajo las luces navideñas de la plaza, los jóvenes músicos de la **Big Band** interpretaron un repertorio navideño con saxofones, clarinetes, trompetas, guitarra, bajo y voz solista. Al terminar, el grupo recorrió la decoración de **Navidad en mi Pueblo** y se tomó una fotografía de recuerdo.",
    ],
  },
  chiminikeArpas: {
    municipality: "distrito-central",
    date: "2026-12-11",
    folder: "chiminike-arpas",
    slug: "arpas-en-armonia-regresa-a-chiminike",
    title: "Arpas en Armonía lleva la segunda presentación a Chiminike",
    summary: "El viernes 11 de diciembre a las 6:00 p. m., Navidad de Paz, Arte y Esperanza volvió a Chiminike, Tegucigalpa, con el ensamble Arpas en Armonía.",
    paragraphs: [
      "El viernes 11 de diciembre, a las 6:00 p. m., **Navidad de Paz, Arte y Esperanza** regresó a Chiminike, Tegucigalpa, para su segunda presentación en el lugar.",
      "Esta vez el escenario fue para **Arpas en Armonía**: un ensamble de arpas de distintos tamaños que interpretó un repertorio navideño ante las familias que visitaron Chiminike esa noche.",
    ],
  },
  sanIgnacio: {
    municipality: "san-ignacio",
    date: "2026-12-12",
    folder: "san-ignacio",
    slug: "la-big-band-en-el-kiosko-del-parque-municipal-de-san-ignacio",
    title: "La Big Band en el kiosko del parque municipal de San Ignacio",
    summary: "El sábado 12 de diciembre a las 4:00 p. m., Navidad de Paz, Arte y Esperanza llegó al kiosko del parque municipal de San Ignacio, Francisco Morazán, con la Big Band.",
    paragraphs: [
      "El sábado 12 de diciembre, a las 4:00 p. m., **Navidad de Paz, Arte y Esperanza** llegó al kiosko del parque municipal de San Ignacio, Francisco Morazán, con una presentación musical abierta a las familias del municipio.",
      "Los jóvenes músicos de la **Big Band** interpretaron un repertorio navideño con saxofones, flauta, corno francés, guitarra, bajo, batería y congas, mientras el parque se iluminaba con su decoración navideña.",
    ],
  },
  ojojona: {
    municipality: "ojojona",
    date: "2026-12-05",
    folder: "ojojona",
    slug: "la-big-band-en-el-parque-central-de-ojojona",
    title: "La Big Band llena de música el parque central de Ojojona",
    summary: "El sábado 5 de diciembre a las 7:30 p. m., Navidad de Paz, Arte y Esperanza llevó la Big Band al parque central de Ojojona, Francisco Morazán.",
    paragraphs: [
      "El sábado 5 de diciembre, a las 7:30 p. m., **Navidad de Paz, Arte y Esperanza** llegó al parque central de Ojojona, Francisco Morazán, con una presentación musical abierta a las familias del municipio.",
      "Frente a la iglesia y entre las luces de **Navidad en mi Pueblo**, los jóvenes músicos de la **Big Band** interpretaron un repertorio navideño con flautas, clarinetes, saxofones, corno francés, batería y voz solista.",
    ],
  },
  tatumbla: {
    municipality: "tatumbla",
    date: "2026-12-08",
    folder: "tatumbla",
    slug: "el-trio-jazz-lleva-la-navidad-a-tatumbla",
    title: "El Trío Jazz lleva la Navidad a Tatumbla",
    summary: "El martes 8 de diciembre a las 7:30 p. m., Navidad de Paz, Arte y Esperanza llegó a la Iglesia Católica de Tatumbla, Francisco Morazán, con el Trío Jazz.",
    paragraphs: [
      "El martes 8 de diciembre, a las 7:30 p. m., **Navidad de Paz, Arte y Esperanza** llegó a la Iglesia Católica de Tatumbla, Francisco Morazán, con una presentación musical abierta a las familias del municipio.",
      "Con voz, guitarra, bajo y batería, el **Trío Jazz** interpretó un repertorio navideño rodeado de las luces de **Navidad en mi Pueblo**.",
    ],
  },
  cantarranas: {
    municipality: "cantarranas",
    date: "2026-12-13",
    folder: "cantarranas",
    slug: "arpas-en-armonia-en-la-plaza-central-de-cantarranas",
    title: "Arpas en Armonía en la Plaza Central de Cantarranas",
    summary: "El domingo 13 de diciembre a las 3:00 p. m., Navidad de Paz, Arte y Esperanza llevó el ensamble Arpas en Armonía a la Plaza Central de Cantarranas, Francisco Morazán.",
    paragraphs: [
      "El domingo 13 de diciembre, a las 3:00 p. m., **Navidad de Paz, Arte y Esperanza** llegó a la Plaza Central de Cantarranas, Francisco Morazán, con una presentación musical abierta a las familias del municipio.",
      "El ensamble **Arpas en Armonía** interpretó un repertorio navideño con arpas de distintos tamaños y voz, en una tarde de **Navidad en mi Pueblo** en la plaza.",
    ],
  },
  mariaAuxiliadora: {
    municipality: "distrito-central",
    date: "2026-12-13",
    folder: "maria-auxiliadora",
    slug: "la-big-band-en-la-parroquia-maria-auxiliadora",
    title: "La Big Band en la Parroquia María Auxiliadora de Comayagüela",
    summary: "El domingo 13 de diciembre a las 5:00 p. m., Navidad de Paz, Arte y Esperanza llevó la Big Band a la Parroquia María Auxiliadora, en Comayagüela.",
    paragraphs: [
      "El domingo 13 de diciembre, a las 5:00 p. m., **Navidad de Paz, Arte y Esperanza** llegó a la Parroquia María Auxiliadora, en Comayagüela, con una presentación musical abierta a la comunidad.",
      "Los jóvenes músicos de la **Big Band** interpretaron un repertorio navideño con flautas, saxofones, clarinetes, trompetas, corno francés y bajo, y cerraron la jornada con una fotografía de grupo.",
    ],
  },
  sanJuancito: {
    municipality: "san-juancito",
    date: "2026-12-13",
    folder: "san-juancito",
    slug: "arpas-en-armonia-en-el-centro-cultural-el-crisol-de-san-juancito",
    title: "Arpas en Armonía en el Centro Cultural El Crisol de San Juancito",
    summary: "El domingo 13 de diciembre a las 10:00 a. m., Navidad de Paz, Arte y Esperanza llevó el ensamble Arpas en Armonía al auditorio del Centro Cultural El Crisol, en San Juancito.",
    paragraphs: [
      "El domingo 13 de diciembre, a las 10:00 a. m., **Navidad de Paz, Arte y Esperanza** llegó a la comunidad de San Juancito con una presentación en el auditorio del **Centro Cultural El Crisol**.",
      "El ensamble **Arpas en Armonía** interpretó un repertorio navideño con arpas de distintos tamaños y voz. La visita incluyó un recorrido por el taller de vidrio y las obras expuestas en El Crisol.",
    ],
  },
  laLibertad: {
    municipality: "la-libertad",
    date: "2026-12-20",
    folder: "la-libertad",
    slug: "big-band-y-trio-jazz-en-la-libertad",
    title: "La Big Band y el Trío Jazz en el Paseo Las Sombrillas de La Libertad",
    summary: "El domingo 20 de diciembre a las 3:00 p. m., Navidad de Paz, Arte y Esperanza llevó la Big Band y el Trío Jazz al Paseo Las Sombrillas, en La Merced, La Libertad.",
    paragraphs: [
      "El domingo 20 de diciembre, a las 3:00 p. m., **Navidad de Paz, Arte y Esperanza** llegó al Paseo Las Sombrillas, en La Merced, municipio de La Libertad, con una presentación musical abierta a las familias.",
      "Bajo la decoración navideña del paseo se presentaron la **Big Band**, con flautas, clarinetes, saxofones, trompeta y corno francés, y el **Trío Jazz**, con voz, guitarra, bajo, congas y batería.",
    ],
  },
  jalaca: {
    municipality: "jalaca",
    date: "2026-12-18",
    folder: "jalaca",
    slug: "la-big-band-en-el-parque-central-de-jalaca",
    title: "La Big Band en el parque central de Jalaca, Talanga",
    summary: "El viernes 18 de diciembre a las 5:00 p. m., Navidad de Paz, Arte y Esperanza llevó la Big Band al parque central de la comunidad de Jalaca, en Talanga.",
    paragraphs: [
      "El viernes 18 de diciembre, a las 5:00 p. m., **Navidad de Paz, Arte y Esperanza** llegó al parque central de la comunidad de Jalaca, en Talanga, Francisco Morazán, con una presentación musical abierta a las familias.",
      "La **Big Band** interpretó un repertorio navideño con flautas, clarinetes, saxofones, bajo y batería, acompañada por arpas, ante el público que llenó el parque.",
    ],
  },
  clausura: {
    municipality: "distrito-central",
    date: "2026-12-19",
    folder: "clausura",
    slug: "gran-concierto-de-clausura-en-la-plaza-de-los-dolores",
    title: "Gran Concierto de Clausura de Navidad de Paz, Arte y Esperanza en la Plaza de Los Dolores",
    summary: "El sábado 19 de diciembre a las 3:30 p. m., la Plaza de Los Dolores, en Tegucigalpa, recibió el Gran Concierto de Clausura de Navidad de Paz, Arte y Esperanza.",
    paragraphs: [
      "El sábado 19 de diciembre, a las 3:30 p. m., **Navidad de Paz, Arte y Esperanza** celebró su **Gran Concierto de Clausura** en la Plaza de Los Dolores, en Tegucigalpa, con una presentación abierta al público.",
      "Los jóvenes músicos de la campaña reunieron en un mismo escenario arpas, vientos, guitarra, bajo, batería y voces para un repertorio navideño frente a la Iglesia de Los Dolores.",
      "Durante la jornada se entregaron reconocimientos a la **Secretaría de las Culturas, las Artes y los Patrimonios de los Pueblos de Honduras (SECAPPH)** y a la **Alcaldía Municipal del Distrito Central** por su apoyo al proyecto.",
    ],
  },
} satisfies Record<string, Coverage>;

/**
 * Parches de contenido: se aplican una sola vez por base de datos y quedan registrados.
 * Sirven para cargar material nuevo en un proyecto que ya existe en producción.
 */
const CONTENT_PATCHES: Array<{ name: string; run: (client: import("pg").PoolClient) => Promise<void> }> = [
  { name: "2026-12-03-cobertura-valle-de-angeles", run: (client) => addCoverage(client, COVERAGE.valleDeAngeles) },
  {
    // Publicación aprobada por FARECOH: se retira solo el recordatorio «[Completar…]».
    name: "2026-12-03-publicar-santa-lucia-y-valle-de-angeles",
    run: (client) => publishPosts(client, [COVERAGE.santaLucia.slug, COVERAGE.valleDeAngeles.slug]),
  },
  {
    // Confirmado por FARECOH: en ambas presentaciones tocó el Trío Jazz.
    name: "2026-12-03-trio-jazz-santa-lucia-y-valle",
    run: (client) => confirmTrioJazz(client),
  },
  {
    name: "2026-12-03-renombrar-trio-jazz",
    run: async (client) => {
      await client.query(
        `UPDATE public.project_groups g SET name = 'Trío Jazz' FROM public.projects p
         WHERE p.id = g.project_id AND p.slug = $1 AND g.slug = 'trio-jazz-latin-jazz'`,
        [PROJECT_SLUG],
      );
      console.log("Agrupación renombrada: Trío Jazz.");
    },
  },
  {
    // Logos oficiales entregados por FARECOH para la franja de instituciones.
    name: "2026-12-03-logos-oficiales",
    run: (client) => attachPartnerLogos(client),
  },
  {
    // Portada de la campaña entregada por FARECOH (plaza navideña).
    name: "2026-12-03-portada-navidad-de-paz",
    run: (client) => attachCover(client),
  },
  {
    // Confirmado por FARECOH: la inauguración en Chiminike fue el 20 de noviembre a las 6:00 p. m.
    name: "2026-12-03-cobertura-chiminike",
    run: async (client) => {
      await client.query(
        `UPDATE public.project_activities a SET activity_time = '6:00 p. m.'
         FROM public.projects p, public.project_municipalities m
         WHERE p.id = a.project_id AND m.id = a.municipality_id AND p.slug = $1
           AND m.slug = 'distrito-central' AND a.activity_date = DATE '2026-11-20'`,
        [PROJECT_SLUG],
      );
      await addCoverage(client, COVERAGE.chiminike);
      await publishPosts(client, [COVERAGE.chiminike.slug]);
    },
  },
  {
    // Confirmado por FARECOH: en la inauguración en Chiminike tocó la Latin Band.
    name: "2026-12-03-latin-band-chiminike",
    run: async (client) => {
      await client.query(
        `INSERT INTO public.project_groups (project_id, slug, name, sort_order)
         SELECT id, 'latin-band', 'Latin Band', 5 FROM public.projects WHERE slug = $1
         ON CONFLICT (project_id, slug) DO NOTHING`,
        [PROJECT_SLUG],
      );
      await client.query(
        `UPDATE public.project_activities a SET group_id = g.id, notes = NULL
         FROM public.projects p, public.project_municipalities m, public.project_groups g
         WHERE p.id = a.project_id AND m.id = a.municipality_id AND g.project_id = p.id AND g.slug = 'latin-band'
           AND p.slug = $1 AND m.slug = 'distrito-central' AND a.activity_date = DATE '2026-11-20'`,
        [PROJECT_SLUG],
      );
      await client.query(
        `UPDATE public.project_posts n SET
           body_md = replace(n.body_md, 'Jóvenes músicos interpretaron', 'Los jóvenes músicos de la **Latin Band** interpretaron'),
           summary = replace(n.summary, 'con una presentación musical', 'con una presentación de la Latin Band')
         FROM public.projects p WHERE p.id = n.project_id AND p.slug = $1 AND n.slug = $2`,
        [PROJECT_SLUG, COVERAGE.chiminike.slug],
      );
      await client.query(
        `UPDATE public.project_media SET caption = 'La Latin Band durante la inauguración en Chiminike.'
         WHERE original_name = '01-banda.jpg' AND caption = 'La agrupación durante la inauguración en Chiminike.'`,
      );
    },
  },
  {
    // Versión en inglés del sitio (/en): traduce el contenido ya cargado sin tocar lo editado en el admin.
    name: "2026-12-19-contenido-en-ingles",
    run: (client) => applyEnglishContent(client),
  },
  {
    // Invitación oficial de FARECOH: Santa Ana se presentó el lunes 7 de diciembre, 6:30 p. m., parque central, Big Band.
    name: "2026-12-21-cobertura-santa-ana",
    run: async (client) => {
      await client.query(
        `UPDATE public.project_activities a
           SET activity_date = DATE '2026-12-07', activity_time = '6:30 p. m.', venue = 'Parque central'
         FROM public.projects p, public.project_municipalities m
         WHERE p.id = a.project_id AND m.id = a.municipality_id AND p.slug = $1 AND m.slug = 'santa-ana'
           AND a.activity_date IN (DATE '2026-12-05', DATE '2026-12-07')`,
        [PROJECT_SLUG],
      );
      await attachInvitation(client, "santa-ana", "2026-12-07", "invitacion-santa-ana.png");
      await addCoverage(client, COVERAGE.santaAna);
      await publishPosts(client, [COVERAGE.santaAna.slug]);
      const photos: Array<{ file: string; caption: string; caption_en: string }> = JSON.parse(
        await readFile(new URL("../database/seeds/assets/santa-ana/fotos.json", import.meta.url), "utf8"),
      );
      for (const photo of photos) {
        await client.query(
          "UPDATE public.project_media SET caption_en = COALESCE(caption_en, $3) WHERE original_name = $1 AND caption = $2",
          [photo.file, photo.caption, photo.caption_en],
        );
      }
      await client.query(
        `UPDATE public.project_posts n SET
           title_en = COALESCE(n.title_en, $3), summary_en = COALESCE(n.summary_en, $4), body_md_en = COALESCE(n.body_md_en, $5)
         FROM public.projects p WHERE p.id = n.project_id AND p.slug = $1 AND n.slug = $2`,
        [
          PROJECT_SLUG,
          COVERAGE.santaAna.slug,
          "The Big Band fills Santa Ana's central park with music",
          "On Monday, December 7 at 6:30 p.m., Christmas of Peace, Art and Hope arrived at the central park in Santa Ana, Francisco Morazán, with a Big Band performance.",
          [
            "On Monday, December 7, at 6:30 p.m., **Christmas of Peace, Art and Hope** arrived at the central park in Santa Ana, Francisco Morazán, with a musical performance open to local families.",
            "The young musicians of the **Big Band** played a Christmas repertoire with saxophones, clarinet, flutes, trumpet and a lead vocalist, on a stage surrounded by the **Navidad en mi Pueblo** decorations. Whole families came to listen and record the performance.",
            ENGLISH_CLOSING,
          ].join("\n\n"),
        ],
      );
    },
  },
  {
    // Invitación oficial de FARECOH: Sabanagrande, jueves 10 de diciembre, 7:00 p. m., Plaza Central, Big Band.
    name: "2026-12-21-cobertura-sabanagrande",
    run: async (client) => {
      await client.query(
        `INSERT INTO public.project_municipalities (project_id, slug, name, department, confirmed)
         SELECT id, 'sabanagrande', 'Sabanagrande', 'Francisco Morazán', true FROM public.projects WHERE slug = $1
         ON CONFLICT DO NOTHING`,
        [PROJECT_SLUG],
      );
      await client.query(
        `INSERT INTO public.project_activities (project_id, municipality_id, group_id, activity_date, activity_time, venue, status)
         SELECT p.id, m.id, g.id, DATE '2026-12-10', '7:00 p. m.', 'Plaza Central', 'scheduled'
         FROM public.projects p
         JOIN public.project_municipalities m ON m.project_id = p.id AND m.slug = 'sabanagrande'
         LEFT JOIN public.project_groups g ON g.project_id = p.id AND g.slug = 'big-band'
         WHERE p.slug = $1
           AND NOT EXISTS (SELECT 1 FROM public.project_activities a WHERE a.municipality_id = m.id AND a.activity_date = DATE '2026-12-10')`,
        [PROJECT_SLUG],
      );
      await attachInvitation(client, "sabanagrande", "2026-12-10", "invitacion-sabanagrande.png");
      await addCoverage(client, COVERAGE.sabanagrande);
      await publishPosts(client, [COVERAGE.sabanagrande.slug]);
      await translateCoverage(client, COVERAGE.sabanagrande, {
        title: "The Big Band lights up Sabanagrande's Central Plaza",
        summary: "On Thursday, December 10 at 7:00 p.m., Christmas of Peace, Art and Hope brought the Big Band's music to the Central Plaza in Sabanagrande, Francisco Morazán.",
        paragraphs: [
          "On Thursday, December 10, at 7:00 p.m., **Christmas of Peace, Art and Hope** arrived at the Central Plaza in Sabanagrande, Francisco Morazán, with a musical performance open to local families.",
          "Under the plaza's Christmas lights, the young musicians of the **Big Band** played a Christmas repertoire with saxophones, clarinets, trumpets, guitar, bass and a lead vocalist. Afterwards, the group walked through the **Navidad en mi Pueblo** decorations and took a souvenir photo.",
        ],
      });
    },
  },
  {
    // Invitación oficial de FARECOH: segunda presentación en Chiminike, viernes 11 de diciembre, 6:00 p. m., Arpas en Armonía.
    name: "2026-12-21-cobertura-chiminike-arpas",
    run: async (client) => {
      await client.query(
        `INSERT INTO public.project_activities (project_id, municipality_id, group_id, activity_date, activity_time, venue, status)
         SELECT p.id, m.id, g.id, DATE '2026-12-11', '6:00 p. m.', 'Chiminike', 'scheduled'
         FROM public.projects p
         JOIN public.project_municipalities m ON m.project_id = p.id AND m.slug = 'distrito-central'
         LEFT JOIN public.project_groups g ON g.project_id = p.id AND g.slug = 'arpas-en-armonia'
         WHERE p.slug = $1
           AND NOT EXISTS (SELECT 1 FROM public.project_activities a WHERE a.municipality_id = m.id AND a.activity_date = DATE '2026-12-11')`,
        [PROJECT_SLUG],
      );
      await attachInvitation(client, "distrito-central", "2026-12-11", "invitacion-chiminike-arpas.png");
      await addCoverage(client, COVERAGE.chiminikeArpas);
      await publishPosts(client, [COVERAGE.chiminikeArpas.slug]);
      await translateCoverage(client, COVERAGE.chiminikeArpas, {
        title: "Arpas en Armonía brings the second performance to Chiminike",
        summary: "On Friday, December 11 at 6:00 p.m., Christmas of Peace, Art and Hope returned to Chiminike, Tegucigalpa, with the Arpas en Armonía harp ensemble.",
        paragraphs: [
          "On Friday, December 11, at 6:00 p.m., **Christmas of Peace, Art and Hope** returned to Chiminike, Tegucigalpa, for its second performance at the venue.",
          "This time the stage belonged to **Arpas en Armonía**, a harp ensemble with instruments of different sizes that played a Christmas repertoire for the families visiting Chiminike that evening.",
        ],
      });
    },
  },
  {
    // Invitación oficial de FARECOH: San Ignacio, sábado 12 de diciembre, 4:00 p. m., kiosko del parque municipal, Big Band.
    name: "2026-12-21-cobertura-san-ignacio",
    run: async (client) => {
      await client.query(
        `UPDATE public.project_activities a SET activity_time = '4:00 p. m.', venue = 'Kiosko del parque municipal'
         FROM public.projects p, public.project_municipalities m
         WHERE p.id = a.project_id AND m.id = a.municipality_id AND p.slug = $1 AND m.slug = 'san-ignacio'
           AND a.activity_date = DATE '2026-12-12'`,
        [PROJECT_SLUG],
      );
      await attachInvitation(client, "san-ignacio", "2026-12-12", "invitacion-san-ignacio.png");
      await addCoverage(client, COVERAGE.sanIgnacio);
      await publishPosts(client, [COVERAGE.sanIgnacio.slug]);
      await translateCoverage(client, COVERAGE.sanIgnacio, {
        title: "The Big Band at the municipal park gazebo in San Ignacio",
        summary: "On Saturday, December 12 at 4:00 p.m., Christmas of Peace, Art and Hope arrived at the municipal park gazebo in San Ignacio, Francisco Morazán, with the Big Band.",
        paragraphs: [
          "On Saturday, December 12, at 4:00 p.m., **Christmas of Peace, Art and Hope** arrived at the municipal park gazebo in San Ignacio, Francisco Morazán, with a musical performance open to local families.",
          "The young musicians of the **Big Band** played a Christmas repertoire with saxophones, flute, French horn, guitar, bass, drums and congas, as the park lit up with its Christmas decorations.",
        ],
      });
    },
  },
  {
    // Las notas cargadas el mismo día se ordenan por fecha de la presentación (la más reciente primero).
    name: "2026-12-21-orden-notas-diciembre",
    run: async (client) => {
      await client.query(
        `WITH ranked AS (
           SELECT n.id, row_number() OVER (ORDER BY n.activity_date DESC) AS position
           FROM public.project_posts n JOIN public.projects p ON p.id = n.project_id
           WHERE p.slug = $1 AND n.slug = ANY($2::text[]) AND n.status = 'published'
         )
         UPDATE public.project_posts n SET published_at = now() - (ranked.position * interval '1 minute')
         FROM ranked WHERE ranked.id = n.id`,
        [PROJECT_SLUG, [COVERAGE.santaAna.slug, COVERAGE.sabanagrande.slug, COVERAGE.chiminikeArpas.slug, COVERAGE.sanIgnacio.slug]],
      );
    },
  },
  {
    // Invitación oficial de FARECOH: Ojojona, sábado 5 de diciembre, 7:30 p. m., parque central, Big Band.
    name: "2026-12-21-cobertura-ojojona",
    run: async (client) => {
      await client.query(
        `UPDATE public.project_activities a SET activity_time = '7:30 p. m.', venue = 'Parque central'
         FROM public.projects p, public.project_municipalities m
         WHERE p.id = a.project_id AND m.id = a.municipality_id AND p.slug = $1 AND m.slug = 'ojojona'
           AND a.activity_date = DATE '2026-12-05'`,
        [PROJECT_SLUG],
      );
      await attachInvitation(client, "ojojona", "2026-12-05", "invitacion-ojojona.png");
      await addCoverage(client, COVERAGE.ojojona);
      await publishPosts(client, [COVERAGE.ojojona.slug]);
      // Presentación anterior a Santa Ana: queda debajo de las notas de diciembre ya publicadas.
      await client.query(
        `UPDATE public.project_posts n SET published_at = (
           SELECT min(x.published_at) - interval '1 minute' FROM public.project_posts x
           WHERE x.project_id = n.project_id AND x.slug = $3)
         FROM public.projects p WHERE p.id = n.project_id AND p.slug = $1 AND n.slug = $2`,
        [PROJECT_SLUG, COVERAGE.ojojona.slug, COVERAGE.santaAna.slug],
      );
      await translateCoverage(client, COVERAGE.ojojona, {
        title: "The Big Band fills Ojojona's central park with music",
        summary: "On Saturday, December 5 at 7:30 p.m., Christmas of Peace, Art and Hope brought the Big Band to the central park in Ojojona, Francisco Morazán.",
        paragraphs: [
          "On Saturday, December 5, at 7:30 p.m., **Christmas of Peace, Art and Hope** arrived at the central park in Ojojona, Francisco Morazán, with a musical performance open to local families.",
          "In front of the church and among the **Navidad en mi Pueblo** lights, the young musicians of the **Big Band** played a Christmas repertoire with flutes, clarinets, saxophones, French horn, drums and a lead vocalist.",
        ],
      });
    },
  },
  {
    // Invitación oficial de FARECOH: Tatumbla, martes 8 de diciembre, 7:30 p. m., Iglesia Católica, Trío Jazz.
    name: "2026-12-21-cobertura-tatumbla",
    run: async (client) => {
      await client.query(
        `UPDATE public.project_activities a SET activity_time = '7:30 p. m.', venue = 'Iglesia Católica'
         FROM public.projects p, public.project_municipalities m
         WHERE p.id = a.project_id AND m.id = a.municipality_id AND p.slug = $1 AND m.slug = 'tatumbla'
           AND a.activity_date = DATE '2026-12-08'`,
        [PROJECT_SLUG],
      );
      await attachInvitation(client, "tatumbla", "2026-12-08", "invitacion-tatumbla.png");
      await addCoverage(client, COVERAGE.tatumbla);
      await publishPosts(client, [COVERAGE.tatumbla.slug]);
      // Entre Santa Ana (7 dic.) y Sabanagrande (10 dic.) en el listado.
      await client.query(
        `UPDATE public.project_posts n SET published_at = (
           SELECT x.published_at + interval '30 seconds' FROM public.project_posts x
           WHERE x.project_id = n.project_id AND x.slug = $3)
         FROM public.projects p WHERE p.id = n.project_id AND p.slug = $1 AND n.slug = $2`,
        [PROJECT_SLUG, COVERAGE.tatumbla.slug, COVERAGE.santaAna.slug],
      );
      await translateCoverage(client, COVERAGE.tatumbla, {
        title: "The Jazz Trio brings Christmas to Tatumbla",
        summary: "On Tuesday, December 8 at 7:30 p.m., Christmas of Peace, Art and Hope arrived at the Catholic church in Tatumbla, Francisco Morazán, with the Jazz Trio.",
        paragraphs: [
          "On Tuesday, December 8, at 7:30 p.m., **Christmas of Peace, Art and Hope** arrived at the Catholic church in Tatumbla, Francisco Morazán, with a musical performance open to local families.",
          "With vocals, guitar, bass and drums, the **Jazz Trio** played a Christmas repertoire surrounded by the **Navidad en mi Pueblo** lights.",
        ],
      });
    },
  },
  {
    // Invitación oficial de FARECOH: Cantarranas, domingo 13 de diciembre, 3:00 p. m., Plaza Central, Arpas en Armonía.
    name: "2026-12-21-cobertura-cantarranas",
    run: async (client) => {
      await client.query(
        `UPDATE public.project_activities a SET activity_time = '3:00 p. m.', venue = 'Plaza Central'
         FROM public.projects p, public.project_municipalities m
         WHERE p.id = a.project_id AND m.id = a.municipality_id AND p.slug = $1 AND m.slug = 'cantarranas'
           AND a.activity_date = DATE '2026-12-13'`,
        [PROJECT_SLUG],
      );
      await attachInvitation(client, "cantarranas", "2026-12-13", "invitacion-cantarranas.png");
      await addCoverage(client, COVERAGE.cantarranas);
      await publishPosts(client, [COVERAGE.cantarranas.slug]);
      await translateCoverage(client, COVERAGE.cantarranas, {
        title: "Arpas en Armonía at Cantarranas' Central Plaza",
        summary: "On Sunday, December 13 at 3:00 p.m., Christmas of Peace, Art and Hope brought the Arpas en Armonía harp ensemble to the Central Plaza in Cantarranas, Francisco Morazán.",
        paragraphs: [
          "On Sunday, December 13, at 3:00 p.m., **Christmas of Peace, Art and Hope** arrived at the Central Plaza in Cantarranas, Francisco Morazán, with a musical performance open to local families.",
          "The **Arpas en Armonía** ensemble played a Christmas repertoire with harps of different sizes and voice, on a **Navidad en mi Pueblo** afternoon in the plaza.",
        ],
      });
    },
  },
  {
    // Invitación oficial de FARECOH: Parroquia María Auxiliadora, Comayagüela, domingo 13 de diciembre, 5:00 p. m., Big Band.
    name: "2026-12-21-cobertura-maria-auxiliadora",
    run: async (client) => {
      await client.query(
        `INSERT INTO public.project_activities (project_id, municipality_id, group_id, activity_date, activity_time, venue, status)
         SELECT p.id, m.id, g.id, DATE '2026-12-13', '5:00 p. m.', 'Parroquia María Auxiliadora, Comayagüela', 'scheduled'
         FROM public.projects p
         JOIN public.project_municipalities m ON m.project_id = p.id AND m.slug = 'distrito-central'
         LEFT JOIN public.project_groups g ON g.project_id = p.id AND g.slug = 'big-band'
         WHERE p.slug = $1
           AND NOT EXISTS (SELECT 1 FROM public.project_activities a WHERE a.municipality_id = m.id AND a.activity_date = DATE '2026-12-13')`,
        [PROJECT_SLUG],
      );
      await attachInvitation(client, "distrito-central", "2026-12-13", "invitacion-maria-auxiliadora.png");
      await addCoverage(client, COVERAGE.mariaAuxiliadora);
      await publishPosts(client, [COVERAGE.mariaAuxiliadora.slug]);
      await translateCoverage(client, COVERAGE.mariaAuxiliadora, {
        title: "The Big Band at María Auxiliadora Parish in Comayagüela",
        summary: "On Sunday, December 13 at 5:00 p.m., Christmas of Peace, Art and Hope brought the Big Band to María Auxiliadora Parish in Comayagüela.",
        paragraphs: [
          "On Sunday, December 13, at 5:00 p.m., **Christmas of Peace, Art and Hope** arrived at María Auxiliadora Parish in Comayagüela with a musical performance open to the community.",
          "The young musicians of the **Big Band** played a Christmas repertoire with flutes, saxophones, clarinets, trumpets, French horn and bass, and closed the evening with a group photo.",
        ],
      });
    },
  },
  {
    // María Auxiliadora (13 dic., 5:00 p. m.) va encima de Cantarranas (13 dic., 3:00 p. m.).
    name: "2026-12-21-orden-13-diciembre",
    run: async (client) => {
      await client.query(
        `UPDATE public.project_posts n SET published_at = (
           SELECT x.published_at + interval '30 seconds' FROM public.project_posts x
           WHERE x.project_id = n.project_id AND x.slug = $3)
         FROM public.projects p WHERE p.id = n.project_id AND p.slug = $1 AND n.slug = $2`,
        [PROJECT_SLUG, COVERAGE.mariaAuxiliadora.slug, COVERAGE.cantarranas.slug],
      );
    },
  },
  {
    // Invitación oficial de FARECOH: San Juancito, domingo 13 de diciembre, 10:00 a. m., auditorio del Centro Cultural El Crisol, Arpas en Armonía.
    name: "2026-12-21-cobertura-san-juancito",
    run: async (client) => {
      await client.query(
        `UPDATE public.project_activities a SET activity_time = '10:00 a. m.', venue = 'Auditorio del Centro Cultural El Crisol'
         FROM public.projects p, public.project_municipalities m
         WHERE p.id = a.project_id AND m.id = a.municipality_id AND p.slug = $1 AND m.slug = 'san-juancito'
           AND a.activity_date = DATE '2026-12-13'`,
        [PROJECT_SLUG],
      );
      await attachInvitation(client, "san-juancito", "2026-12-13", "invitacion-san-juancito.png");
      await addCoverage(client, COVERAGE.sanJuancito);
      await publishPosts(client, [COVERAGE.sanJuancito.slug]);
      // Fue la primera presentación del 13 de diciembre: queda debajo de Cantarranas.
      await client.query(
        `UPDATE public.project_posts n SET published_at = (
           SELECT x.published_at - interval '30 seconds' FROM public.project_posts x
           WHERE x.project_id = n.project_id AND x.slug = $3)
         FROM public.projects p WHERE p.id = n.project_id AND p.slug = $1 AND n.slug = $2`,
        [PROJECT_SLUG, COVERAGE.sanJuancito.slug, COVERAGE.cantarranas.slug],
      );
      await translateCoverage(client, COVERAGE.sanJuancito, {
        title: "Arpas en Armonía at El Crisol Cultural Center in San Juancito",
        summary: "On Sunday, December 13 at 10:00 a.m., Christmas of Peace, Art and Hope brought the Arpas en Armonía harp ensemble to the auditorium of El Crisol Cultural Center in San Juancito.",
        paragraphs: [
          "On Sunday, December 13, at 10:00 a.m., **Christmas of Peace, Art and Hope** arrived in the community of San Juancito with a performance in the auditorium of **El Crisol Cultural Center**.",
          "The **Arpas en Armonía** ensemble played a Christmas repertoire with harps of different sizes and voice. The visit included a tour of El Crisol's glass workshop and the artworks on display.",
        ],
      });
    },
  },
  {
    // Corrección: las fotos cargadas como Jalaca eran de La Libertad (domingo 20 de diciembre, 3:00 p. m.,
    // Paseo Las Sombrillas, La Merced, Big Band y Trío Jazz). Jalaca (18 dic.) queda programada con su invitación.
    name: "2026-12-21-cobertura-la-libertad",
    run: async (client) => {
      const old = "la-big-band-en-el-parque-central-de-jalaca-talanga";
      await client.query(
        `DELETE FROM public.project_media x USING public.project_posts n, public.projects p
         WHERE x.post_id = n.id AND n.project_id = p.id AND p.slug = $1 AND n.slug = $2`,
        [PROJECT_SLUG, old],
      );
      await client.query(
        `DELETE FROM public.project_posts n USING public.projects p WHERE n.project_id = p.id AND p.slug = $1 AND n.slug = $2`,
        [PROJECT_SLUG, old],
      );
      await client.query(
        `UPDATE public.project_activities a SET activity_time = '5:00 p. m.', venue = 'Parque Central', status = 'scheduled'
         FROM public.projects p, public.project_municipalities m
         WHERE p.id = a.project_id AND m.id = a.municipality_id AND p.slug = $1 AND m.slug = 'jalaca'
           AND a.activity_date = DATE '2026-12-18'`,
        [PROJECT_SLUG],
      );
      await attachInvitation(client, "jalaca", "2026-12-18", "invitacion-jalaca.png");

      await client.query(
        `INSERT INTO public.project_municipalities (project_id, slug, name, department, confirmed)
         SELECT id, 'la-libertad', 'La Libertad', 'Francisco Morazán', true FROM public.projects WHERE slug = $1
         ON CONFLICT DO NOTHING`,
        [PROJECT_SLUG],
      );
      await client.query(
        `INSERT INTO public.project_activities (project_id, municipality_id, group_id, activity_date, activity_time, venue, status, notes, notes_en)
         SELECT p.id, m.id, g.id, DATE '2026-12-20', '3:00 p. m.', 'Paseo Las Sombrillas, La Merced', 'scheduled',
                'Big Band y Trío Jazz', 'Big Band and Jazz Trio'
         FROM public.projects p
         JOIN public.project_municipalities m ON m.project_id = p.id AND m.slug = 'la-libertad'
         LEFT JOIN public.project_groups g ON g.project_id = p.id AND g.slug = 'big-band'
         WHERE p.slug = $1
           AND NOT EXISTS (SELECT 1 FROM public.project_activities a WHERE a.municipality_id = m.id AND a.activity_date = DATE '2026-12-20')`,
        [PROJECT_SLUG],
      );
      await attachInvitation(client, "la-libertad", "2026-12-20", "invitacion-la-libertad.png");
      await addCoverage(client, COVERAGE.laLibertad);
      await publishPosts(client, [COVERAGE.laLibertad.slug]);
      await translateCoverage(client, COVERAGE.laLibertad, {
        title: "The Big Band and the Jazz Trio at Paseo Las Sombrillas in La Libertad",
        summary: "On Sunday, December 20 at 3:00 p.m., Christmas of Peace, Art and Hope brought the Big Band and the Jazz Trio to Paseo Las Sombrillas in La Merced, La Libertad.",
        paragraphs: [
          "On Sunday, December 20, at 3:00 p.m., **Christmas of Peace, Art and Hope** arrived at Paseo Las Sombrillas in La Merced, in the municipality of La Libertad, with a musical performance open to families.",
          "Under the Christmas decorations, the **Big Band** played with flutes, clarinets, saxophones, trumpet and French horn, and the **Jazz Trio** performed with vocals, guitar, bass, congas and drums.",
        ],
      });
    },
  },
  {
    // Fotos de Jalaca, Talanga (viernes 18 de diciembre, 5:00 p. m., Parque Central, Big Band).
    name: "2026-12-21-cobertura-jalaca-fotos",
    run: async (client) => {
      await addCoverage(client, COVERAGE.jalaca);
      await publishPosts(client, [COVERAGE.jalaca.slug]);
      // Debajo de La Libertad (20 dic.).
      await client.query(
        `UPDATE public.project_posts n SET published_at = (
           SELECT x.published_at - interval '30 seconds' FROM public.project_posts x
           WHERE x.project_id = n.project_id AND x.slug = $3)
         FROM public.projects p WHERE p.id = n.project_id AND p.slug = $1 AND n.slug = $2`,
        [PROJECT_SLUG, COVERAGE.jalaca.slug, COVERAGE.laLibertad.slug],
      );
      await translateCoverage(client, COVERAGE.jalaca, {
        title: "The Big Band at the central park of Jalaca, Talanga",
        summary: "On Friday, December 18 at 5:00 p.m., Christmas of Peace, Art and Hope brought the Big Band to the central park of the Jalaca community in Talanga.",
        paragraphs: [
          "On Friday, December 18, at 5:00 p.m., **Christmas of Peace, Art and Hope** arrived at the central park of the Jalaca community in Talanga, Francisco Morazán, with a musical performance open to families.",
          "The **Big Band** played a Christmas repertoire with flutes, clarinets, saxophones, bass and drums, joined by harps, before an audience that filled the park.",
        ],
      });
    },
  },
  {
    // Invitación oficial de FARECOH: Gran Concierto de Clausura, sábado 19 de diciembre, 3:30 p. m., Plaza de Los Dolores.
    // Queda fijada arriba en el listado, aunque La Libertad (20 dic.) fue un día después.
    name: "2026-12-21-cobertura-clausura",
    run: async (client) => {
      await client.query(
        `INSERT INTO public.project_activities (project_id, municipality_id, activity_date, activity_time, venue, status, title, title_en)
         SELECT p.id, m.id, DATE '2026-12-19', '3:30 p. m.', 'Plaza de Los Dolores, Tegucigalpa', 'scheduled',
                'Gran Concierto de Clausura', 'Grand Closing Concert'
         FROM public.projects p
         JOIN public.project_municipalities m ON m.project_id = p.id AND m.slug = 'distrito-central'
         WHERE p.slug = $1
           AND NOT EXISTS (SELECT 1 FROM public.project_activities a WHERE a.municipality_id = m.id AND a.activity_date = DATE '2026-12-19')`,
        [PROJECT_SLUG],
      );
      await attachInvitation(client, "distrito-central", "2026-12-19", "invitacion-clausura.png");
      await addCoverage(client, COVERAGE.clausura);
      await publishPosts(client, [COVERAGE.clausura.slug]);
      await client.query(
        `UPDATE public.project_posts n SET pinned = true FROM public.projects p
         WHERE p.id = n.project_id AND p.slug = $1 AND n.slug = $2`,
        [PROJECT_SLUG, COVERAGE.clausura.slug],
      );
      await translateCoverage(client, COVERAGE.clausura, {
        title: "Grand Closing Concert of Christmas of Peace, Art and Hope at Plaza de Los Dolores",
        summary: "On Saturday, December 19 at 3:30 p.m., Plaza de Los Dolores in Tegucigalpa hosted the Grand Closing Concert of Christmas of Peace, Art and Hope.",
        paragraphs: [
          "On Saturday, December 19, at 3:30 p.m., **Christmas of Peace, Art and Hope** held its **Grand Closing Concert** at Plaza de Los Dolores in Tegucigalpa, with a performance open to the public.",
          "The campaign's young musicians brought harps, winds, guitar, bass, drums and voices together on one stage for a Christmas repertoire in front of Los Dolores Church.",
          "During the event, recognitions were presented to the **Secretariat of Cultures, Arts and Heritage of the Peoples of Honduras (SECAPPH)** and the **Municipality of the Central District** for their support of the project.",
        ],
      });
    },
  },
];

const { values } = parseArgs({ options: { operational: { type: "boolean" } } });
const files = ["roles.sql", "events_pink_floyd.sql", "ticket_layouts.sql", "project_navidad_de_paz.sql"];
if (values.operational) files.push("optional_pink_floyd_operational.sql");

// Admin inicial opcional: se crea solo si ADMIN_EMAIL y ADMIN_PASSWORD están definidas
// y el usuario todavía no existe. Nunca cambia la contraseña de un usuario existente.
const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD;
const adminName = process.env.ADMIN_NAME?.trim() || "Administrador FARECOH";
if (adminEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(adminEmail)) {
  throw new Error("ADMIN_EMAIL no es un correo válido.");
}
if (adminEmail && (!adminPassword || adminPassword.length < 10)) {
  throw new Error("ADMIN_PASSWORD debe tener al menos 10 caracteres cuando se define ADMIN_EMAIL.");
}

const pool = getDbPool();
try {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock($1)", [652026]);
    const projectExisted = (
      await client.query("SELECT 1 FROM public.projects WHERE slug = 'navidad-de-paz-arte-y-esperanza'")
    ).rowCount;
    for (const file of files) {
      await client.query(await readFile(new URL(`../database/seeds/${file}`, import.meta.url), "utf8"));
    }
    if (!projectExisted) {
      await attachInvitations(client);
      await addCoverage(client, COVERAGE.santaLucia);
    }
    await applyContentPatches(client);
    if (adminEmail && adminPassword) {
      const result = await client.query(
        `INSERT INTO public.users (email, password_hash, full_name, role_id)
         SELECT $1, $2, $3, id FROM public.roles WHERE name = 'super_admin'
         ON CONFLICT (email) DO NOTHING`,
        [adminEmail, await hashPassword(adminPassword), adminName],
      );
      console.log(result.rowCount ? `Administrador inicial creado: ${adminEmail}` : `Administrador ${adminEmail} ya existía; sin cambios.`);
    }
    const { rows: staff } = await client.query<{ total: number }>("SELECT count(*)::int AS total FROM public.users");
    if (!staff[0].total) {
      console.warn(
        "AVISO: no hay ningún usuario en la base. Define ADMIN_EMAIL y ADMIN_PASSWORD (mínimo 10 caracteres) " +
          "en las variables del servicio y vuelve a desplegar, o ejecuta pnpm db:create-admin.",
      );
    }
    await client.query("COMMIT");
    console.log("Datos iniciales aplicados.");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
} finally {
  await pool.end();
}

/** Adjunta las invitaciones oficiales solo al crear el proyecto (nunca las repone después). */
/** Adjunta la invitación oficial a la actividad de un municipio y fecha (si aún no tiene). */
async function attachInvitation(client: import("pg").PoolClient, municipality: string, date: string, file: string) {
  const image = await processImage(await readFile(new URL(`../database/seeds/assets/${file}`, import.meta.url)), "invitation");
  const { rows } = await client.query<{ id: string }>(
    `WITH target AS (
       SELECT a.id AS activity_id, a.project_id, a.municipality_id
       FROM public.project_activities a
       JOIN public.project_municipalities m ON m.id = a.municipality_id
       JOIN public.projects p ON p.id = a.project_id
       WHERE p.slug = $1 AND m.slug = $2 AND a.activity_date = $3::date AND a.invitation_media_id IS NULL
       LIMIT 1
     )
     INSERT INTO public.project_media
       (project_id, kind, width, height, bytes, thumb, original_name, municipality_id, activity_id, caption, caption_en, credit, uploaded_by)
     SELECT project_id, 'invitation', $4, $5, $6, $7, $8, municipality_id, activity_id, 'Arte oficial de invitación', 'Official invitation artwork', 'FARECOH', 'seed'
     FROM target
     RETURNING id, activity_id`,
    [PROJECT_SLUG, municipality, date, image.width, image.height, image.bytes, image.thumb, file],
  );
  if (rows[0]) await client.query("UPDATE public.project_activities SET invitation_media_id = $1 WHERE id = $2", [rows[0].id, rows[0].activity_id]);
}

async function attachInvitations(client: import("pg").PoolClient) {
  const invitations = [
    { municipality: "santa-lucia", date: "2026-11-27", file: "invitacion-santa-lucia.jpg" },
    { municipality: "valle-de-angeles", date: "2026-12-04", file: "invitacion-valle-de-angeles.jpg" },
  ];
  for (const item of invitations) {
    const image = await processImage(
      await readFile(new URL(`../database/seeds/assets/${item.file}`, import.meta.url)),
      "invitation",
    );
    const { rows } = await client.query<{ id: string }>(
      `WITH target AS (
         SELECT a.id AS activity_id, a.project_id, a.municipality_id
         FROM public.project_activities a
         JOIN public.project_municipalities m ON m.id = a.municipality_id
         JOIN public.projects p ON p.id = a.project_id
         WHERE p.slug = 'navidad-de-paz-arte-y-esperanza' AND m.slug = $1 AND a.activity_date = $7::date
         LIMIT 1
       )
       INSERT INTO public.project_media
         (project_id, kind, width, height, bytes, thumb, original_name, municipality_id, activity_id, caption, credit, uploaded_by)
       SELECT project_id, 'invitation', $2, $3, $4, $5, $6, municipality_id, activity_id, 'Arte oficial de invitación', 'FARECOH', 'seed'
       FROM target
       RETURNING id, activity_id`,
      [item.municipality, image.width, image.height, image.bytes, image.thumb, item.file, item.date],
    );
    if (rows[0]) {
      await client.query("UPDATE public.project_activities SET invitation_media_id = $1 WHERE id = (SELECT activity_id FROM public.project_media WHERE id = $1)", [rows[0].id]);
    }
  }
  console.log("Proyecto «Navidad de Paz, Arte y Esperanza» creado con sus invitaciones.");
}


/**
 * Marca la presentación como realizada (si seguía «programada»), crea la nota EN BORRADOR
 * y sube su galería. Idempotente: si la nota ya existe o la presentación no está, no hace nada.
 */
async function addCoverage(client: import("pg").PoolClient, coverage: Coverage) {
  const { rows } = await client.query<{ project_id: string; activity_id: string; municipality_id: string }>(
    `SELECT a.project_id, a.id AS activity_id, a.municipality_id
     FROM public.project_activities a
     JOIN public.project_municipalities m ON m.id = a.municipality_id
     JOIN public.projects p ON p.id = a.project_id
     WHERE p.slug = $1 AND m.slug = $2 AND a.activity_date = $3::date`,
    [PROJECT_SLUG, coverage.municipality, coverage.date],
  );
  const target = rows[0];
  if (!target) {
    console.warn(`Cobertura omitida: no existe la presentación ${coverage.municipality} ${coverage.date}.`);
    return;
  }
  const exists = await client.query("SELECT 1 FROM public.project_posts WHERE project_id = $1 AND slug = $2", [target.project_id, coverage.slug]);
  if (exists.rowCount) return;

  await client.query("UPDATE public.project_activities SET status = 'done' WHERE id = $1 AND status = 'scheduled'", [target.activity_id]);
  const body = [...coverage.paragraphs, "## El arte nos une esta Navidad", ABOUT, TODO, AGENDA_LINK].join("\n\n");
  const post = await client.query<{ id: string }>(
    `INSERT INTO public.project_posts (project_id, slug, title, summary, body_md, category, municipality_id, activity_id, activity_date, status, created_by)
     VALUES ($1, $2, $3, $4, $5, 'coverage', $6, $7, $8::date, 'draft', 'seed') RETURNING id`,
    [target.project_id, coverage.slug, coverage.title, coverage.summary, body, target.municipality_id, target.activity_id, coverage.date],
  );
  const postId = post.rows[0].id;
  const folder = new URL(`../database/seeds/assets/${coverage.folder}/`, import.meta.url);
  const photos: Array<{ file: string; caption: string }> = JSON.parse(await readFile(new URL("fotos.json", folder), "utf8"));
  let coverId: string | null = null;
  for (const [index, photo] of photos.entries()) {
    const image = await processImage(await readFile(new URL(photo.file, folder)), "photo");
    const { rows: saved } = await client.query<{ id: string }>(
      `INSERT INTO public.project_media (project_id, kind, width, height, bytes, thumb, original_name, caption,
         municipality_id, activity_id, post_id, sort_order, uploaded_by)
       VALUES ($1, 'photo', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'seed') RETURNING id`,
      [target.project_id, image.width, image.height, image.bytes, image.thumb, photo.file, photo.caption,
        target.municipality_id, target.activity_id, postId, index],
    );
    coverId ??= saved[0].id;
  }
  await client.query("UPDATE public.project_posts SET cover_media_id = $1 WHERE id = $2", [coverId, postId]);
  console.log(`Cobertura «${coverage.title}» creada en borrador con ${photos.length} fotos.`);
}

/** Publica notas en borrador quitando el párrafo de pendientes. No toca notas ya publicadas. */
async function publishPosts(client: import("pg").PoolClient, slugs: string[]) {
  const { rows } = await client.query<{ id: string; slug: string; body_md: string }>(
    `SELECT n.id, n.slug, n.body_md FROM public.project_posts n JOIN public.projects p ON p.id = n.project_id
     WHERE p.slug = $1 AND n.slug = ANY($2::text[]) AND n.status = 'draft'
     ORDER BY n.activity_date NULLS FIRST`,
    [PROJECT_SLUG, slugs],
  );
  for (const [index, post] of rows.entries()) {
    const body = post.body_md
      .split(/\n{2,}/)
      .filter((paragraph) => !/^\[(completar|pendiente)/i.test(paragraph.trim()))
      .join("\n\n");
    await client.query(
      // Escalonadas por fecha de actividad: la más reciente queda primera en el listado.
      `UPDATE public.project_posts SET body_md = $1, status = 'published',
         published_at = COALESCE(published_at, now() - make_interval(mins => $3)) WHERE id = $2`,
      [body, post.id, rows.length - 1 - index],
    );
    await client.query(
      "INSERT INTO public.audit_logs (action, entity, entity_id, performed_by) VALUES ('project_post_published', 'project_posts', $1, 'seed')",
      [post.id],
    );
    console.log(`Nota publicada: ${post.slug}`);
  }
}

async function confirmTrioJazz(client: import("pg").PoolClient) {
  const replacements: Array<[string, string, string]> = [
    [COVERAGE.santaLucia.slug,
      "los músicos interpretaron un repertorio con voz, guitarra eléctrica, bajo y batería.",
      "el **Trío Jazz** de la campaña interpretó un repertorio con voz, guitarra eléctrica, bajo y batería."],
    [COVERAGE.valleDeAngeles.slug,
      "los músicos de la campaña —identificados con camisetas del proyecto— interpretaron un repertorio",
      "el **Trío Jazz** de la campaña —identificado con camisetas del proyecto— interpretó un repertorio"],
  ];
  for (const [slug, from, to] of replacements) {
    await client.query(
      `UPDATE public.project_posts n SET body_md = replace(n.body_md, $2, $3)
       FROM public.projects p WHERE p.id = n.project_id AND p.slug = $4 AND n.slug = $1`,
      [slug, from, to, PROJECT_SLUG],
    );
  }
  // La agrupación en la agenda (por si fue cambiada a mano).
  await client.query(
    `UPDATE public.project_activities a SET group_id = g.id
     FROM public.project_groups g, public.project_municipalities m, public.projects p
     WHERE p.slug = $1 AND a.project_id = p.id AND g.project_id = p.id AND g.slug = 'trio-jazz-latin-jazz'
       AND m.id = a.municipality_id AND ((m.slug = 'santa-lucia' AND a.activity_date = DATE '2026-11-27')
         OR (m.slug = 'valle-de-angeles' AND a.activity_date = DATE '2026-12-01'))`,
    [PROJECT_SLUG],
  );
  console.log("Trío Jazz confirmado en Santa Lucía y Valle de Ángeles.");
}

async function applyContentPatches(client: import("pg").PoolClient) {
  const project = await client.query("SELECT 1 FROM public.projects WHERE slug = $1", [PROJECT_SLUG]);
  if (!project.rowCount) return;
  await client.query("CREATE TABLE IF NOT EXISTS public.content_patches (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())");
  for (const patch of CONTENT_PATCHES) {
    const done = await client.query("SELECT 1 FROM public.content_patches WHERE name = $1", [patch.name]);
    if (done.rowCount) continue;
    await patch.run(client);
    await client.query("INSERT INTO public.content_patches (name) VALUES ($1)", [patch.name]);
  }
}

/** Asocia los logos oficiales a las instituciones del proyecto (se recortan los márgenes blancos). */
async function attachPartnerLogos(client: import("pg").PoolClient) {
  const files: Record<string, string> = {
    FARECOH: "farecoh.png",
    SECAPPH: "secapph.png",
    "Somos Cultura": "somos-cultura.png",
    "Navidad en mi Pueblo": "navidad-en-mi-pueblo.png",
  };
  const { rows } = await client.query<{ id: string; partners: Array<{ name: string; url?: string | null; media_id?: string | null }> }>(
    "SELECT id, partners FROM public.projects WHERE slug = 'navidad-de-paz-arte-y-esperanza'",
  );
  const project = rows[0];
  if (!project) return;
  const { default: sharp } = await import("sharp");
  const partners = [];
  for (const partner of project.partners) {
    const file = files[partner.name];
    if (!file || partner.media_id) { partners.push(partner); continue; }
    const raw = await readFile(new URL(`../database/seeds/assets/logos/${file}`, import.meta.url));
    const trimmed = await sharp(raw).trim({ background: "#ffffff", threshold: 12 }).png().toBuffer();
    const image = await processImage(trimmed, "logo");
    const media = await client.query<{ id: string }>(
      `INSERT INTO public.project_media (project_id, kind, width, height, bytes, thumb, original_name, caption, credit, uploaded_by)
       VALUES ($1, 'logo', $2, $3, $4, $5, $6, $7, $7, 'seed') RETURNING id`,
      [project.id, image.width, image.height, image.bytes, image.thumb, file, partner.name],
    );
    partners.push({ ...partner, media_id: media.rows[0].id });
  }
  await client.query("UPDATE public.projects SET partners = $2::jsonb WHERE id = $1", [project.id, JSON.stringify(partners)]);
}

/** Pone la portada de la campaña solo si el proyecto aún no tiene una. */
async function attachCover(client: import("pg").PoolClient) {
  const image = await processImage(
    await readFile(new URL("../database/seeds/assets/portada-navidad-de-paz.png", import.meta.url)),
    "cover",
  );
  await client.query(
    `WITH target AS (
       SELECT id FROM public.projects WHERE slug = 'navidad-de-paz-arte-y-esperanza' AND cover_media_id IS NULL
     ), media AS (
       INSERT INTO public.project_media (project_id, kind, width, height, bytes, thumb, original_name, caption, credit, uploaded_by)
       SELECT id, 'cover', $1, $2, $3, $4, 'portada-navidad-de-paz.png', 'Plaza navideña junto a una iglesia colonial', 'FARECOH', 'seed'
       FROM target RETURNING id, project_id
     )
     UPDATE public.projects p SET cover_media_id = media.id FROM media WHERE p.id = media.project_id`,
    [image.width, image.height, image.bytes, image.thumb],
  );
}

/** Guarda la versión en inglés de una cobertura (nota y pies de foto de fotos.json), sin pisar lo editado. */
async function translateCoverage(
  client: import("pg").PoolClient,
  coverage: Coverage,
  en: { title: string; summary: string; paragraphs: string[] },
) {
  const photos: Array<{ file: string; caption: string; caption_en?: string }> = JSON.parse(
    await readFile(new URL(`../database/seeds/assets/${coverage.folder}/fotos.json`, import.meta.url), "utf8"),
  );
  for (const photo of photos) {
    if (!photo.caption_en) continue;
    await client.query(
      "UPDATE public.project_media SET caption_en = COALESCE(caption_en, $3) WHERE original_name = $1 AND caption = $2",
      [photo.file, photo.caption, photo.caption_en],
    );
  }
  await client.query(
    `UPDATE public.project_posts n SET
       title_en = COALESCE(n.title_en, $3), summary_en = COALESCE(n.summary_en, $4), body_md_en = COALESCE(n.body_md_en, $5)
     FROM public.projects p WHERE p.id = n.project_id AND p.slug = $1 AND n.slug = $2`,
    [PROJECT_SLUG, coverage.slug, en.title, en.summary, [...en.paragraphs, ENGLISH_CLOSING].join("\n\n")],
  );
}
