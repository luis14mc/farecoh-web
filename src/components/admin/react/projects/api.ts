/** Cliente de la API del admin de proyectos (mismo origen, cookie de sesión). */
export class ApiError extends Error {}

export async function api<T>(projectId: string, path: string, init: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  const response = await fetch(`/api/admin/projects/${projectId}${path ? `/${path}` : ""}`, {
    method: init.method ?? (init.body || init.form ? "POST" : "GET"),
    headers: init.form ? undefined : init.body ? { "Content-Type": "application/json" } : undefined,
    body: init.form ?? (init.body ? JSON.stringify(init.body) : undefined),
    credentials: "same-origin",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) throw new ApiError("Tu sesión expiró. Vuelve a iniciar sesión.");
    throw new ApiError((data as { error?: string }).error ?? "No se pudo completar la operación.");
  }
  return data as T;
}

export const errorText = (error: unknown) => (error instanceof Error ? error.message : "Ocurrió un error inesperado.");
