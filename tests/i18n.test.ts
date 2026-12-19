import assert from "node:assert/strict";
import { test } from "node:test";
import { localizeHtml, localizePath, pathFor, pick, stripLangPrefix } from "../src/i18n/index.ts";
import { localizePost, localizeProject } from "../src/services/projects/localize.ts";

test("localizePath antepone /en solo a rutas públicas", () => {
  assert.equal(localizePath("/", "en"), "/en");
  assert.equal(localizePath("/programas#cultura-paz", "en"), "/en/programas#cultura-paz");
  assert.equal(localizePath("/programas", "es"), "/programas");
  for (const path of ["/admin/login", "/api/tickets/reserve", "/media/abc?s=thumb", "/images/logo.png", "/en/programas"]) {
    assert.equal(localizePath(path, "en"), path.startsWith("/en/") ? path : path);
  }
});

test("stripLangPrefix y pathFor son inversos", () => {
  assert.equal(stripLangPrefix("/en"), "/");
  assert.equal(stripLangPrefix("/en/eventos/x"), "/eventos/x");
  assert.equal(pathFor("/", "en"), "/en");
  assert.equal(pathFor("/eventos", "es"), "/eventos");
});

test("localizeHtml reescribe enlaces internos y respeta data-keep-href", () => {
  const html = `<a href="/programas">P</a><a href="/media/1">M</a><a href="https://x.org/a">X</a>` +
    `<a href="/" data-keep-href>ES</a><img src="/images/a.webp"><form action="/eventos"></form><a href="/#apoya">A</a>`;
  const out = localizeHtml(html);
  assert.match(out, /href="\/en\/programas"/);
  assert.match(out, /href="\/media\/1"/);
  assert.match(out, /href="https:\/\/x\.org\/a"/);
  assert.match(out, /<a href="\/" data-keep-href>/);
  assert.match(out, /src="\/images\/a\.webp"/);
  assert.match(out, /action="\/en\/eventos"/);
  assert.match(out, /href="\/en#apoya"/);
});

test("pick y localizePost usan el inglés con respaldo en español", () => {
  assert.equal(pick("en", "Hola", "Hello"), "Hello");
  assert.equal(pick("en", "Hola", "  "), "Hola");
  assert.equal(pick("es", "Hola", "Hello"), "Hola");
  const post = { title: "Nota", summary: "Resumen", body_md: "Texto", title_en: "Story", summary_en: null, body_md_en: "Text" };
  const en = localizePost(post, "en");
  assert.equal(en.title, "Story");
  assert.equal(en.body_md, "Text");
  assert.equal(en.summary, null, "no mezcla un resumen en español con un cuerpo en inglés");
  assert.deepEqual(localizePost(post, "es"), post);
  const untranslated = localizePost({ ...post, title_en: null, body_md_en: null }, "en");
  assert.equal(untranslated.summary, "Resumen");
});

test("localizeProject respeta los campos vacíos", () => {
  const project = { title: "Navidad", tagline: "Lema", summary: null, body_md: null, region: "FM", title_en: "Christmas", tagline_en: "" };
  const en = localizeProject(project, "en");
  assert.equal(en.title, "Christmas");
  assert.equal(en.tagline, "Lema");
});
