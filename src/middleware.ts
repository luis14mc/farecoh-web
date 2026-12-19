import { defineMiddleware } from "astro:middleware";
import { isAuthConfigured } from "@/lib/auth";
import { requireAdminAccess, roleHomePath } from "@/lib/rbac";
import { isLocalizable, localizeHtml, stripLangPrefix } from "@/i18n";

const PUBLIC_ADMIN_PATHS = new Set(["/admin/login", "/admin/no-autorizado", "/admin/reset-password"]);

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  // Sitio público en inglés: /en/... se sirve con las mismas páginas y Astro.locals.lang = "en".
  if (pathname === "/en" || pathname.startsWith("/en/")) {
    const base = stripLangPrefix(pathname);
    if (!isLocalizable(base)) return context.redirect(base, 301);
    context.locals.lang = "en";
    context.locals.basePath = base;
    const response = await next(`${base}${context.url.search}`);
    const location = response.headers.get("location");
    if (location && location.startsWith("/") && isLocalizable(location)) {
      const headers = new Headers(response.headers);
      headers.set("location", `/en${location === "/" ? "" : location}`);
      return new Response(response.body, { status: response.status, headers });
    }
    const type = response.headers.get("content-type") ?? "";
    if (!type.includes("text/html")) return response;
    const html = localizeHtml(await response.text());
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    return new Response(html, { status: response.status, headers });
  }
  if (!context.locals.lang) {
    context.locals.lang = "es";
    context.locals.basePath = pathname;
  }

  const apiMatch = pathname.match(/^\/api\/admin\/(events|projects)(?:\/|$)/);
  const apiEvents = Boolean(apiMatch);
  const apiPermissionPath = apiMatch ? `/admin/${apiMatch[1]}` : pathname;
  if (!apiEvents && !pathname.startsWith("/admin")) return next();

  if (!isAuthConfigured()) {
    if (PUBLIC_ADMIN_PATHS.has(pathname)) return next();
    return new Response("Admin auth is not configured. Set DATABASE_URL and AUTH_SECRET.", {
      status: 503,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  if (PUBLIC_ADMIN_PATHS.has(pathname)) return next();

  const access = await requireAdminAccess(context, apiPermissionPath).catch(() => ({
    ok: false as const,
    profile: null,
    reason: "unauthenticated" as const,
  }));

  if (apiEvents && !access.ok) {
    const unauthorized = access.reason === "unauthenticated";
    return Response.json({ error: unauthorized ? "Inicia sesión." : "Acceso denegado." }, {
      status: unauthorized ? 401 : 403,
    });
  }

  if (!access.ok && access.reason === "unauthenticated") {
    const redirectTo = encodeURIComponent(`${pathname}${context.url.search}`);
    return context.redirect(`/admin/login?redirect=${redirectTo}`);
  }

  if (!access.ok && access.reason === "no_profile") {
    return context.redirect("/admin/no-autorizado");
  }

  if (!access.ok && access.reason === "unauthorized") {
    const fallback = roleHomePath[access.profile!.role] ?? "/admin/no-autorizado";
    if (normalizePath(pathname) === normalizePath(fallback)) {
      return context.redirect("/admin/no-autorizado");
    }
    return context.redirect(fallback);
  }

  context.locals.staffProfile = access.profile ?? undefined;
  return next();
});

function normalizePath(pathname: string): string {
  return pathname.replace(/\/$/, "") || "/";
}
