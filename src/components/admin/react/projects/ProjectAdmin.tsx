import { useState } from "react";
import { CalendarDays, ExternalLink, FileText, Images, Landmark, MapPinned, Music2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Activity, Group, MediaItem, Municipality, Post, Project } from "@/services/projects/repository";
import { ActivitiesTab } from "./ActivitiesTab";
import { GroupsTab, MunicipalitiesTab } from "./CatalogTabs";
import { PhotosTab } from "./PhotosTab";
import { PostsTab } from "./PostsTab";
import { ProjectTab } from "./ProjectTab";

const TABS = [
  { key: "posts", label: "Noticias", icon: FileText },
  { key: "agenda", label: "Agenda", icon: CalendarDays },
  { key: "photos", label: "Fotos", icon: Images },
  { key: "project", label: "Proyecto", icon: Landmark },
  { key: "groups", label: "Agrupaciones", icon: Music2 },
  { key: "municipalities", label: "Municipios", icon: MapPinned },
] as const;
type TabKey = (typeof TABS)[number]["key"];

export function ProjectAdmin(props: {
  project: Project; posts: Post[]; activities: Activity[]; groups: Group[]; municipalities: Municipality[]; media: MediaItem[]; initialTab?: string;
}) {
  const [project, setProject] = useState(props.project);
  const [posts, setPosts] = useState(props.posts);
  const [activities, setActivities] = useState(props.activities);
  const [groups, setGroups] = useState(props.groups);
  const [municipalities, setMunicipalities] = useState(props.municipalities);
  const [media, setMedia] = useState(props.media);
  const [tab, setTab] = useState<TabKey>(TABS.some((t) => t.key === props.initialTab) ? (props.initialTab as TabKey) : "posts");

  const go = (key: TabKey) => {
    setTab(key);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", key);
    window.history.replaceState(null, "", url);
  };
  const counts: Partial<Record<TabKey, number>> = { posts: posts.length, agenda: activities.length, photos: media.length, groups: groups.length, municipalities: municipalities.length };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-lg border bg-card p-1" role="tablist" aria-label="Secciones del proyecto">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button key={key} role="tab" aria-selected={tab === key} type="button" onClick={() => go(key)}
              className={cn("inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                tab === key ? "bg-[#082451] text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
              <Icon className="h-4 w-4" /> {label}
              {counts[key] !== undefined && <span className={cn("rounded px-1 text-[10px]", tab === key ? "bg-white/15" : "bg-muted")}>{counts[key]}</span>}
            </button>
          ))}
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href={`/proyectos/${project.slug}${project.status === "draft" ? "?vista-previa=1" : ""}`} target="_blank" rel="noreferrer"><ExternalLink /> Ver micrositio</a>
        </Button>
      </div>

      {tab === "posts" && <PostsTab project={project} posts={posts} setPosts={setPosts} media={media} setMedia={setMedia} municipalities={municipalities} activities={activities} />}
      {tab === "agenda" && <ActivitiesTab project={project} activities={activities} setActivities={setActivities} municipalities={municipalities} groups={groups} media={media} setMedia={setMedia} />}
      {tab === "photos" && <PhotosTab project={project} media={media} setMedia={setMedia} municipalities={municipalities} activities={activities} posts={posts} />}
      {tab === "project" && <ProjectTab project={project} setProject={setProject} media={media} setMedia={setMedia} />}
      {tab === "groups" && <GroupsTab project={project} groups={groups} setGroups={setGroups} media={media} setMedia={setMedia}
        activityCount={(id) => activities.filter((a) => a.group_id === id).length} />}
      {tab === "municipalities" && <MunicipalitiesTab project={project} municipalities={municipalities} setMunicipalities={setMunicipalities}
        activityCount={(id) => activities.filter((a) => a.municipality_id === id).length} />}
    </div>
  );
}
