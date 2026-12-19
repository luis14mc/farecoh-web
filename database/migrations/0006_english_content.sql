-- Contenido en inglés para el sitio público (/en). Todos los campos son opcionales:
-- si están vacíos, el sitio en inglés muestra el texto en español.

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS title_en TEXT,
  ADD COLUMN IF NOT EXISTS subtitle_en TEXT,
  ADD COLUMN IF NOT EXISTS description_en TEXT;

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS title_en TEXT,
  ADD COLUMN IF NOT EXISTS tagline_en TEXT,
  ADD COLUMN IF NOT EXISTS summary_en TEXT,
  ADD COLUMN IF NOT EXISTS body_md_en TEXT,
  ADD COLUMN IF NOT EXISTS region_en TEXT;

ALTER TABLE public.project_groups
  ADD COLUMN IF NOT EXISTS name_en TEXT,
  ADD COLUMN IF NOT EXISTS description_en TEXT;

ALTER TABLE public.project_municipalities
  ADD COLUMN IF NOT EXISTS description_en TEXT;

ALTER TABLE public.project_activities
  ADD COLUMN IF NOT EXISTS title_en TEXT,
  ADD COLUMN IF NOT EXISTS notes_en TEXT;

ALTER TABLE public.project_posts
  ADD COLUMN IF NOT EXISTS title_en TEXT,
  ADD COLUMN IF NOT EXISTS summary_en TEXT,
  ADD COLUMN IF NOT EXISTS body_md_en TEXT;

ALTER TABLE public.project_media
  ADD COLUMN IF NOT EXISTS caption_en TEXT;
