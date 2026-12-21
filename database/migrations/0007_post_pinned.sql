-- Notas fijadas: aparecen primero en el listado de notas del proyecto y en la portada.
ALTER TABLE public.project_posts ADD COLUMN IF NOT EXISTS pinned BOOLEAN NOT NULL DEFAULT false;
