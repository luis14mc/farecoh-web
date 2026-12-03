import type { APIRoute } from "astro";
import { buildSitemapXml } from "@/lib/seo";
import { eventImage } from "@/data/seo";
import { listPublicEvents } from "@/services/public-events";
import { listPosts, listProjects } from "@/services/projects/repository";

export const GET: APIRoute = async () => {
  const lastmod = new Date().toISOString().split("T")[0];
  const events = await listPublicEvents();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Tegucigalpa" }).format(new Date());
  const projects = await listProjects().catch(() => []);
  const projectEntries = (
    await Promise.all(
      projects.map(async (project) => {
        const base = `/proyectos/${project.slug}`;
        const day = (value: string) => new Date(value).toISOString().split("T")[0];
        const posts = await listPosts(project.id, { limit: 500 }).catch(() => []);
        return [
          { path: base, changefreq: "weekly" as const, priority: "0.8", lastmod: day(project.updated_at),
            image: project.cover_media_id ? `/media/${project.cover_media_id}?f=jpg` : undefined },
          { path: `${base}/agenda`, changefreq: "daily" as const, priority: "0.7" },
          { path: `${base}/noticias`, changefreq: "daily" as const, priority: "0.7" },
          ...posts.map((post) => ({
            path: `${base}/noticias/${post.slug}`, changefreq: "monthly" as const, priority: "0.6", lastmod: day(post.updated_at),
            image: post.cover_media_id ? `/media/${post.cover_media_id}?f=jpg` : undefined,
          })),
        ];
      }),
    )
  ).flat();
  const body = buildSitemapXml(
    lastmod,
    [...projectEntries, ...events.map((event) => ({
      path: `/eventos/${encodeURIComponent(event.slug)}`,
      changefreq: event.event_date >= today ? ("weekly" as const) : ("monthly" as const),
      priority: event.event_date >= today ? "0.8" : "0.4",
      lastmod: event.updated_at ? new Date(event.updated_at).toISOString().split("T")[0] : lastmod,
      image: eventImage(event),
    }))],
  );

  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
