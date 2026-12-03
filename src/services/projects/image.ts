/**
 * Procesamiento seguro de imágenes subidas desde el admin.
 *
 * - Valida el contenido real (no la extensión ni el Content-Type del navegador).
 * - Corrige la orientación EXIF y elimina TODOS los metadatos (incluida la ubicación GPS del iPhone).
 * - Genera una versión web (máx. 2000 px) y una miniatura (máx. 640 px) en WebP.
 */
import sharp from "sharp";
import { ProjectError } from "./validation.ts";

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB por foto (iPhone 13 Pro Max ≈ 3–8 MB en JPEG)
export const MAX_FILES_PER_UPLOAD = 30;
const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp", "avif", "tiff", "gif"]);
const MAX_PIXELS = 80_000_000;

export interface ProcessedImage {
  bytes: Buffer;
  thumb: Buffer;
  width: number;
  height: number;
}

export async function processImage(input: Buffer, kind: "photo" | "logo" | "invitation" | "cover" = "photo"): Promise<ProcessedImage> {
  if (input.byteLength === 0) throw new ProjectError("El archivo está vacío.");
  if (input.byteLength > MAX_UPLOAD_BYTES) throw new ProjectError("La imagen supera 20 MB.");

  let metadata: sharp.Metadata;
  try {
    metadata = await sharp(input, { limitInputPixels: MAX_PIXELS }).metadata();
  } catch {
    throw new ProjectError("El archivo no es una imagen válida.");
  }
  if (metadata.format === "heif") {
    throw new ProjectError("Las fotos HEIC no son compatibles. En el iPhone usa «Más compatible» en Ajustes › Cámara › Formatos, o súbela desde Safari (se convierte a JPEG).");
  }
  if (!metadata.format || !ACCEPTED_FORMATS.has(metadata.format)) {
    throw new ProjectError("Formato no permitido. Usa JPG, PNG o WebP.");
  }

  // Logos e invitaciones conservan transparencia y nitidez; fotos se comprimen más.
  const isGraphic = kind === "logo" || kind === "invitation";
  const maxSide = kind === "logo" ? 800 : 2000;
  const quality = isGraphic ? 90 : 80;

  const base = () => sharp(input, { limitInputPixels: MAX_PIXELS, animated: false }).rotate();
  try {
    const { data: bytes, info } = await base()
      .resize({ width: maxSide, height: maxSide, fit: "inside", withoutEnlargement: true })
      .webp({ quality, effort: 4, alphaQuality: 100, lossless: kind === "logo" && metadata.format === "png" ? false : false })
      .toBuffer({ resolveWithObject: true });
    const thumb = await base()
      .resize({ width: 640, height: 640, fit: "inside", withoutEnlargement: true })
      .webp({ quality: isGraphic ? 85 : 72, effort: 4 })
      .toBuffer();
    return { bytes, thumb, width: info.width, height: info.height };
  } catch {
    throw new ProjectError("No se pudo procesar la imagen.");
  }
}
