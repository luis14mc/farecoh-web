import type { APIRoute } from "astro";
import sharp from "sharp";
import { getMediaBinary } from "@/services/projects/repository";

/** Imágenes de proyectos: /media/:id (2000 px) o /media/:id?s=thumb (640 px). Inmutables. */
export const GET: APIRoute = async ({ params, url, request }) => {
  const id = params.id ?? "";
  const size = url.searchParams.get("s") === "thumb" ? "thumb" : "full";
  // ?f=jpg: versión JPEG 1200 px para vistas previas en redes (WhatsApp, Facebook).
  const asJpeg = url.searchParams.get("f") === "jpg";
  const etag = `"${id}-${size}${asJpeg ? "-jpg" : ""}"`;
  if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: { ETag: etag } });
  const media = await getMediaBinary(id, size).catch(() => null);
  if (!media) return new Response("No encontrado", { status: 404 });
  const body = asJpeg
    ? await sharp(media.data).resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true }).flatten({ background: "#ffffff" }).jpeg({ quality: 82 }).toBuffer()
    : media.data;
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": asJpeg ? "image/jpeg" : media.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: etag,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
};
