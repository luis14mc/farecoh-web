import type { APIRoute } from "astro";
import { projectResponse, readJson } from "@/services/projects/api";
import { listProjects, saveProject } from "@/services/projects/repository";
import { validateProject } from "@/services/projects/validation";

export const GET: APIRoute = (context) => projectResponse(context, () => listProjects({ includeDrafts: true }));

export const POST: APIRoute = (context) =>
  projectResponse(context, async (actor) => saveProject(null, validateProject(await readJson(context.request)), actor), 201);
