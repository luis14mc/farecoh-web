/**
 * API REST del admin de proyectos.
 *   PATCH  /api/admin/projects/:id                       → editar proyecto
 *   POST   /api/admin/projects/:id/{groups|municipalities|activities|posts}
 *   PATCH  /api/admin/projects/:id/{…}/:itemId
 *   DELETE /api/admin/projects/:id/{…|media}/:itemId
 *   POST   /api/admin/projects/:id/media                 → subir imágenes (multipart, campo «files»)
 *   PATCH  /api/admin/projects/:id/media/:mediaId         → descripción, créditos, relaciones
 */
import type { APIRoute } from "astro";
import { projectResponse, readJson } from "@/services/projects/api";
import { MAX_FILES_PER_UPLOAD, MAX_UPLOAD_BYTES, processImage } from "@/services/projects/image";
import {
  deleteResource,
  getProjectById,
  insertMedia,
  listMedia,
  saveActivity,
  saveGroup,
  saveMunicipality,
  savePost,
  saveProject,
  updateMediaMeta,
  type DeletableResource,
} from "@/services/projects/repository";
import {
  isUuid,
  ProjectError,
  validateActivity,
  validateGroup,
  validateMediaMeta,
  validateMunicipality,
  validatePost,
  validateProject,
} from "@/services/projects/validation";

const SAVERS = {
  groups: (projectId: string, id: string | null, input: Record<string, unknown>, actor: string) => saveGroup(projectId, id, validateGroup(input), actor),
  municipalities: (projectId: string, id: string | null, input: Record<string, unknown>, actor: string) => saveMunicipality(projectId, id, validateMunicipality(input), actor),
  activities: (projectId: string, id: string | null, input: Record<string, unknown>, actor: string) => saveActivity(projectId, id, validateActivity(input), actor),
  posts: (projectId: string, id: string | null, input: Record<string, unknown>, actor: string) => savePost(projectId, id, validatePost(input), actor),
};
type SavableResource = keyof typeof SAVERS;
const MEDIA_KINDS = new Set(["photo", "logo", "invitation", "cover"]);

function parsePath(path: string | undefined) {
  const [resource, itemId, ...rest] = (path ?? "").split("/").filter(Boolean);
  if (rest.length) throw new ProjectError("Ruta no encontrada.", 404);
  if (itemId && !isUuid(itemId)) throw new ProjectError("Registro no encontrado.", 404);
  return { resource: resource ?? "", itemId: itemId ?? null };
}

async function requireProject(id: string | undefined) {
  const project = await getProjectById(id ?? "");
  if (!project) throw new ProjectError("Proyecto no encontrado.", 404);
  return project;
}

export const GET: APIRoute = (context) =>
  projectResponse(context, async () => {
    const project = await requireProject(context.params.id);
    const { resource } = parsePath(context.params.path);
    if (resource === "media") {
      const post = context.url.searchParams.get("post");
      return listMedia(project.id, { postId: isUuid(post) ? post : undefined });
    }
    if (!resource) return project;
    throw new ProjectError("Ruta no encontrada.", 404);
  });

export const POST: APIRoute = (context) =>
  projectResponse(context, async (actor) => {
    const project = await requireProject(context.params.id);
    const { resource, itemId } = parsePath(context.params.path);
    if (itemId) throw new ProjectError("Ruta no encontrada.", 404);

    if (resource === "media") {
      const form = await context.request.formData().catch(() => {
        throw new ProjectError("No se recibieron archivos.");
      });
      const files = form.getAll("files").filter((item): item is File => item instanceof File && item.size > 0);
      if (!files.length) throw new ProjectError("Selecciona al menos una imagen.");
      if (files.length > MAX_FILES_PER_UPLOAD) throw new ProjectError(`Máximo ${MAX_FILES_PER_UPLOAD} imágenes por carga.`);
      const kind = String(form.get("kind") ?? "photo");
      if (!MEDIA_KINDS.has(kind)) throw new ProjectError("Tipo de imagen inválido.");
      const meta = validateMediaMeta({
        caption: form.get("caption") ?? null,
        credit: form.get("credit") ?? null,
        municipality_id: form.get("municipality_id") || null,
        activity_id: form.get("activity_id") || null,
        post_id: form.get("post_id") || null,
      });
      const saved = [];
      const errors: Array<{ name: string; error: string }> = [];
      for (const file of files) {
        if (file.size > MAX_UPLOAD_BYTES) {
          errors.push({ name: file.name, error: "Supera 20 MB." });
          continue;
        }
        try {
          const image = await processImage(Buffer.from(await file.arrayBuffer()), kind as "photo");
          saved.push(await insertMedia(project.id, image, {
            kind: kind as "photo",
            original_name: file.name.slice(0, 200),
            original_size: file.size,
            caption: meta.caption,
            credit: meta.credit,
            municipality_id: meta.municipality_id,
            activity_id: meta.activity_id,
            post_id: meta.post_id,
          }, actor));
        } catch (error) {
          if (!(error instanceof ProjectError)) throw error;
          errors.push({ name: file.name, error: error.message });
        }
      }
      if (!saved.length) throw new ProjectError(errors.map((e) => `${e.name}: ${e.error}`).join(" "));
      return { saved, errors };
    }

    if (resource in SAVERS) {
      return SAVERS[resource as SavableResource](project.id, null, await readJson(context.request), actor);
    }
    throw new ProjectError("Ruta no encontrada.", 404);
  }, 201);

export const PATCH: APIRoute = (context) =>
  projectResponse(context, async (actor) => {
    const project = await requireProject(context.params.id);
    const { resource, itemId } = parsePath(context.params.path);
    const input = await readJson(context.request);
    if (!resource) return saveProject(project.id, validateProject({ ...project, ...input }), actor);
    if (!itemId) throw new ProjectError("Ruta no encontrada.", 404);
    if (resource === "media") return updateMediaMeta(project.id, itemId, validateMediaMeta(input), actor);
    if (resource in SAVERS) return SAVERS[resource as SavableResource](project.id, itemId, input, actor);
    throw new ProjectError("Ruta no encontrada.", 404);
  });

export const DELETE: APIRoute = (context) =>
  projectResponse(context, async (actor) => {
    const project = await requireProject(context.params.id);
    const { resource, itemId } = parsePath(context.params.path);
    if (!itemId || !["groups", "municipalities", "activities", "posts", "media"].includes(resource)) {
      throw new ProjectError("Ruta no encontrada.", 404);
    }
    return deleteResource(project.id, resource as DeletableResource, itemId, actor);
  });
