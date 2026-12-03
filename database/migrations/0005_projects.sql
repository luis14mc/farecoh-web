-- Módulo genérico de proyectos institucionales (campañas, giras, programas temporales).
-- Primer uso: «Navidad de Paz, Arte y Esperanza». Reutilizable para futuros proyectos.

CREATE FUNCTION public.touch_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- Imágenes optimizadas (WebP) guardadas en la base: el disco de Railway es efímero.
CREATE TABLE public.project_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID,
  kind TEXT NOT NULL DEFAULT 'photo' CHECK (kind IN ('photo', 'logo', 'invitation', 'cover')),
  mime TEXT NOT NULL DEFAULT 'image/webp',
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  bytes BYTEA NOT NULL,
  thumb BYTEA NOT NULL,
  original_name TEXT,
  original_size INTEGER,
  caption TEXT,
  credit TEXT,
  municipality_id UUID,
  activity_id UUID,
  post_id UUID,
  sort_order INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  uploaded_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title TEXT NOT NULL,
  tagline TEXT,
  summary TEXT,
  body_md TEXT,
  period_start DATE,
  period_end DATE,
  region TEXT,
  -- Meta declarada (no es un resultado): p. ej. «18 municipios de Francisco Morazán».
  planned_scope TEXT,
  cover_media_id UUID REFERENCES public.project_media(id) ON DELETE SET NULL,
  -- [{ "name": "SECAPPH", "media_id": "…", "url": "https://…" }]
  partners JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (period_end IS NULL OR period_start IS NULL OR period_end >= period_start)
);

ALTER TABLE public.project_media
  ADD CONSTRAINT project_media_project_fk FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;

CREATE TABLE public.project_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  slug TEXT NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name TEXT NOT NULL,
  description TEXT,
  photo_media_id UUID REFERENCES public.project_media(id) ON DELETE SET NULL,
  members_count INTEGER CHECK (members_count IS NULL OR members_count >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, slug)
);

CREATE TABLE public.project_municipalities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  slug TEXT NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT 'Francisco Morazán',
  description TEXT,
  photo_media_id UUID REFERENCES public.project_media(id) ON DELETE SET NULL,
  latitude NUMERIC(9, 6),
  longitude NUMERIC(9, 6),
  confirmed BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, slug)
);

CREATE TABLE public.project_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  municipality_id UUID NOT NULL REFERENCES public.project_municipalities(id) ON DELETE RESTRICT,
  group_id UUID REFERENCES public.project_groups(id) ON DELETE SET NULL,
  title TEXT,
  activity_date DATE NOT NULL,
  activity_time TEXT,
  venue TEXT,
  maps_url TEXT CHECK (maps_url IS NULL OR maps_url ~ '^https://'),
  status TEXT NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'done', 'rescheduled', 'cancelled')),
  notes TEXT,
  invitation_media_id UUID REFERENCES public.project_media(id) ON DELETE SET NULL,
  -- Indicadores registrados y validados por el equipo (nunca estimados).
  attendees INTEGER CHECK (attendees IS NULL OR attendees >= 0),
  artists INTEGER CHECK (artists IS NULL OR artists >= 0),
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.project_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  slug TEXT NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title TEXT NOT NULL,
  summary TEXT,
  body_md TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'news'
    CHECK (category IN ('news', 'performance', 'coverage', 'statement', 'impact')),
  cover_media_id UUID REFERENCES public.project_media(id) ON DELETE SET NULL,
  municipality_id UUID REFERENCES public.project_municipalities(id) ON DELETE SET NULL,
  activity_id UUID REFERENCES public.project_activities(id) ON DELETE SET NULL,
  activity_date DATE,
  author TEXT NOT NULL DEFAULT 'Comunicaciones FARECOH',
  -- [{ "network": "facebook", "url": "https://…" }]
  social_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at TIMESTAMPTZ,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, slug)
);

ALTER TABLE public.project_media
  ADD CONSTRAINT project_media_municipality_fk FOREIGN KEY (municipality_id) REFERENCES public.project_municipalities(id) ON DELETE SET NULL,
  ADD CONSTRAINT project_media_activity_fk FOREIGN KEY (activity_id) REFERENCES public.project_activities(id) ON DELETE SET NULL,
  ADD CONSTRAINT project_media_post_fk FOREIGN KEY (post_id) REFERENCES public.project_posts(id) ON DELETE SET NULL;

CREATE INDEX project_media_project_idx ON public.project_media (project_id, kind, created_at DESC);
CREATE INDEX project_media_post_idx ON public.project_media (post_id, sort_order);
CREATE INDEX project_media_activity_idx ON public.project_media (activity_id);
CREATE INDEX project_activities_agenda_idx ON public.project_activities (project_id, activity_date);
CREATE INDEX project_posts_feed_idx ON public.project_posts (project_id, status, published_at DESC);

CREATE TRIGGER projects_updated_at BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER project_groups_updated_at BEFORE UPDATE ON public.project_groups FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER project_municipalities_updated_at BEFORE UPDATE ON public.project_municipalities FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER project_activities_updated_at BEFORE UPDATE ON public.project_activities FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER project_posts_updated_at BEFORE UPDATE ON public.project_posts FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
