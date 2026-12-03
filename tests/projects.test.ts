import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { markdownToText, renderMarkdown } from "../src/services/projects/markdown.ts";
import { processImage } from "../src/services/projects/image.ts";
import {
  ProjectError,
  publicActivityState,
  toSlug,
  validateActivity,
  validatePost,
  validateProject,
} from "../src/services/projects/validation.ts";

const MUNI = "3f0e4f2a-1b2c-4d5e-8f90-123456789abc";

test("toSlug genera direcciones amigables", () => {
  assert.equal(toSlug("Navidad de Paz, Arte y Esperanza"), "navidad-de-paz-arte-y-esperanza");
  assert.equal(toSlug("  Valle de Ángeles: ¡Big Band!  "), "valle-de-angeles-big-band");
});

test("validateProject exige título y fechas coherentes", () => {
  assert.throws(() => validateProject({}), ProjectError);
  assert.throws(() => validateProject({ title: "X", period_start: "2026-12-20", period_end: "2026-11-20" }), /cierre/);
  const ok = validateProject({ title: "Navidad de Paz", partners: [{ name: "SECAPPH" }] });
  assert.equal(ok.slug, "navidad-de-paz");
  assert.equal(ok.status, "draft");
  assert.deepEqual(ok.partners, [{ name: "SECAPPH", media_id: null, url: null }]);
});

test("validateActivity: fecha real, mapas https y cifras solo si se realizó", () => {
  const base = { municipality_id: MUNI, activity_date: "2026-12-04" };
  assert.equal(validateActivity(base).status, "scheduled");
  assert.throws(() => validateActivity({ ...base, activity_date: "2026-02-30" }), /fecha válida/);
  assert.throws(() => validateActivity({ ...base, maps_url: "javascript:alert(1)" }), /https/);
  assert.throws(() => validateActivity({ ...base, attendees: 300 }), /realizada/);
  assert.equal(validateActivity({ ...base, status: "done", attendees: "300", artists: 18 }).attendees, 300);
  assert.throws(() => validateActivity({ ...base, status: "done", attendees: -1 }), /entero/);
});

test("validatePost: borrador libre, publicar exige contenido y enlaces https", () => {
  assert.equal(validatePost({ title: "Nota" }).status, "draft");
  assert.throws(() => validatePost({ title: "Nota", status: "published", body_md: "corto" }), /40 caracteres/);
  assert.throws(() => validatePost({ title: "Nota", status: "published", body_md: "Texto suficientemente largo para la nota.\n\n[Completar antes de publicar: cifras]" }), /Completar/);
  assert.throws(() => validatePost({ title: "Nota", social_links: [{ network: "facebook", url: "http://x.com" }] }), /https/);
  const post = validatePost({ title: "Big Band en Valle de Ángeles", category: "coverage", social_links: [{ network: "facebook", url: "https://facebook.com/farecoh/posts/1" }] });
  assert.equal(post.slug, "big-band-en-valle-de-angeles");
  assert.equal(post.category, "coverage");
  assert.throws(() => validatePost({ title: "N", category: "spam" }), /categoría/);
});

test("publicActivityState no afirma que algo ocurrió sin confirmación", () => {
  assert.deepEqual(publicActivityState("scheduled", "2026-11-27", "2026-12-03"), { key: "pending", label: "Por confirmar" });
  assert.equal(publicActivityState("scheduled", "2026-12-08", "2026-12-03").label, "Próxima");
  assert.equal(publicActivityState("cancelled", "2026-12-04", "2026-12-03").label, "Cancelada");
});

test("renderMarkdown escapa HTML y bloquea enlaces peligrosos", () => {
  const html = renderMarkdown('<script>alert(1)</script>\n\n[clic](javascript:alert(1)) y <img src=x onerror=alert(1)>');
  assert.ok(!html.includes("<script>"));
  assert.ok(!html.includes("<img src=x"));
  assert.ok(!html.includes("javascript:"));
  assert.ok(html.includes("&lt;script&gt;"));
});

test("renderMarkdown soporta el formato editorial", () => {
  const html = renderMarkdown(
    "## La Big Band\n\nUn **concierto** con *invitados*.\n\n- Uno\n- Dos\n\n> El arte nos une\n\n[Facebook](https://facebook.com/farecoh)\n\n![Público](/media/3f0e4f2a-1b2c-4d5e-8f90-123456789abc)",
  );
  assert.match(html, /<h2>La Big Band<\/h2>/);
  assert.match(html, /<strong>concierto<\/strong>/);
  assert.match(html, /<em>invitados<\/em>/);
  assert.match(html, /<ul><li>Uno<\/li><li>Dos<\/li><\/ul>/);
  assert.match(html, /<blockquote>/);
  assert.match(html, /href="https:\/\/facebook.com\/farecoh" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /<img src="\/media\/3f0e4f2a-1b2c-4d5e-8f90-123456789abc" alt="Público" loading="lazy"/);
  // Imágenes externas no se insertan.
  assert.ok(!renderMarkdown("![x](https://evil.example/a.png)").includes("<img"));
  assert.equal(markdownToText("## Título\n\nTexto con **negrita** y [enlace](https://a.b)."), "Título Texto con negrita y enlace.");
});

test("processImage corrige orientación, elimina GPS/EXIF y genera WebP", async () => {
  // JPEG 4:3 horizontal con EXIF (orientación 6 = rotar 90°) y GPS.
  const jpeg = await sharp({ create: { width: 4032, height: 3024, channels: 3, background: "#336699" } })
    .jpeg()
    .withMetadata({ orientation: 6, exif: { IFD0: { Make: "Apple", Model: "iPhone 13 Pro Max" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "14/1 5/1 0/1" } } })
    .toBuffer();
  const source = await sharp(jpeg).metadata();
  assert.equal(source.orientation, 6);
  assert.ok(source.exif, "la foto de prueba trae EXIF");
  const result = await processImage(jpeg, "photo");
  assert.equal(result.width, 1500); // rotada: 3024×4032 → máx 2000 de alto
  assert.equal(result.height, 2000);
  const meta = await sharp(result.bytes).metadata();
  assert.equal(meta.format, "webp");
  assert.equal(meta.exif, undefined);
  const thumb = await sharp(result.thumb).metadata();
  assert.ok(Math.max(thumb.width!, thumb.height!) <= 640);
});

test("processImage rechaza archivos que no son imágenes", async () => {
  await assert.rejects(processImage(Buffer.from("<?php echo 1; ?>")), /no es una imagen válida/);
  await assert.rejects(processImage(Buffer.alloc(0)), /vacío/);
});
