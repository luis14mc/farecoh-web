import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { hashPassword } from "../src/lib/auth.ts";
import { getDbPool } from "../src/lib/db.ts";
import { processImage } from "../src/services/projects/image.ts";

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
      await attachSantaLuciaCoverage(client);
    }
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
 * Primera cobertura: Santa Lucía (27 nov). La presentación se marca como realizada
 * (hay registro fotográfico) y se crea la nota de prensa EN BORRADOR con su galería.
 * Sin cifras de asistencia: el equipo las registra solo si están validadas.
 */
async function attachSantaLuciaCoverage(client: import("pg").PoolClient) {
  const { rows } = await client.query<{ project_id: string; activity_id: string; municipality_id: string }>(
    `SELECT a.project_id, a.id AS activity_id, a.municipality_id
     FROM public.project_activities a
     JOIN public.project_municipalities m ON m.id = a.municipality_id
     JOIN public.projects p ON p.id = a.project_id
     WHERE p.slug = 'navidad-de-paz-arte-y-esperanza' AND m.slug = 'santa-lucia' AND a.activity_date = DATE '2026-11-27'`,
  );
  const target = rows[0];
  if (!target) return;
  await client.query("UPDATE public.project_activities SET status = 'done' WHERE id = $1", [target.activity_id]);

  const body = [
    "El viernes 27 de noviembre, el proyecto **Navidad de Paz, Arte y Esperanza** llegó a la Plaza del parque de Santa Lucía, Francisco Morazán, con una presentación musical en vivo para las familias del municipio.",
    "",
    "Entre la iluminación navideña de la plaza, los músicos interpretaron un repertorio con voz, guitarra eléctrica, bajo y batería. La actividad contó con la participación de autoridades municipales y de representantes de la iniciativa, que compartieron unas palabras con el público.",
    "",
    "## El arte nos une esta Navidad",
    "",
    "Navidad de Paz, Arte y Esperanza es una iniciativa cultural de FARECOH en colaboración con la Secretaría de las Culturas, las Artes y los Patrimonios de los Pueblos de Honduras (SECAPPH), que lleva presentaciones musicales a municipios de Francisco Morazán durante la temporada navideña.",
    "",
    "[Completar antes de publicar: repertorio interpretado, nombre de la agrupación y de sus integrantes, cifras de asistencia validadas y declaraciones con nombre y cargo.]",
    "",
    "Consulta las [próximas presentaciones](/proyectos/navidad-de-paz-arte-y-esperanza/agenda) en la agenda del proyecto.",
  ].join("\n");

  const post = await client.query<{ id: string }>(
    `INSERT INTO public.project_posts (project_id, slug, title, summary, body_md, category, municipality_id, activity_id, activity_date, status, created_by)
     VALUES ($1, 'musica-en-vivo-en-la-plaza-de-santa-lucia', 'Música en vivo en la plaza de Santa Lucía',
       'El viernes 27 de noviembre, Navidad de Paz, Arte y Esperanza llevó una presentación musical a la Plaza del parque de Santa Lucía, Francisco Morazán.',
       $2, 'coverage', $3, $4, DATE '2026-11-27', 'draft', 'seed')
     RETURNING id`,
    [target.project_id, body, target.municipality_id, target.activity_id],
  );
  const postId = post.rows[0].id;

  const folder = new URL("../database/seeds/assets/santa-lucia/", import.meta.url);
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
  console.log(`Nota de Santa Lucía creada en borrador con ${photos.length} fotos.`);
}
