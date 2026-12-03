import type { APIContext } from "astro";
import { ProjectError } from "./validation";

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const input = await request.json().catch(() => null);
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new ProjectError("Solicitud inválida.");
  return input as Record<string, unknown>;
}

/** El middleware ya validó sesión y permisos de /admin/projects; aquí solo se toma el actor. */
export async function projectResponse(context: APIContext, run: (actor: string) => Promise<unknown>, status = 200) {
  const actor = context.locals.staffProfile?.email;
  if (!actor) return Response.json({ error: "Inicia sesión." }, { status: 401 });
  try {
    return Response.json(await run(actor), { status, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ProjectError) return Response.json({ error: error.message }, { status: error.status });
    console.error("Error en proyectos:", error);
    return Response.json({ error: "No se pudo completar la operación." }, { status: 500 });
  }
}
