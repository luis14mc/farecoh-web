-- Proyecto «Navidad de Paz, Arte y Esperanza».
-- Se crea una sola vez: si el proyecto ya existe no se toca nada, para no
-- sobrescribir ni recrear lo que el equipo edite o borre desde el admin.
-- Solo datos confirmados: no se inventan horas, lugares, agrupaciones ni resultados.
DO $$
DECLARE
  p UUID;
  g_big UUID;
  g_trio UUID;
  g_arpas UUID;
BEGIN
  IF EXISTS (SELECT 1 FROM public.projects WHERE slug = 'navidad-de-paz-arte-y-esperanza') THEN
    RETURN;
  END IF;

  INSERT INTO public.projects (slug, title, tagline, summary, body_md, period_start, period_end, region, planned_scope, partners, status, featured)
  VALUES (
    'navidad-de-paz-arte-y-esperanza',
    'Navidad de Paz, Arte y Esperanza',
    'El arte nos une esta Navidad.',
    'Una iniciativa cultural de FARECOH, en colaboración con la Secretaría de las Culturas, las Artes y los Patrimonios de los Pueblos de Honduras (SECAPPH), que acerca la música y el arte a las comunidades hondureñas durante la temporada navideña.',
    E'## Propósito\n\n**Navidad de Paz, Arte y Esperanza** busca acercar la música y el arte a las comunidades hondureñas durante la temporada navideña, promoviendo la convivencia familiar, el acceso a la cultura y el fortalecimiento de la identidad artística nacional.\n\n## El acceso a la cultura\n\nLlevar presentaciones musicales a los municipios permite que más familias disfruten del arte en sus propias comunidades, en espacios públicos y abiertos para todas las edades.\n\n## Comunidades y colaboración\n\nEl proyecto es ejecutado por FARECOH en colaboración con la SECAPPH, junto a las líneas institucionales **Somos Cultura** y **Navidad en mi Pueblo**, y con la participación de las comunidades anfitrionas de cada municipio.',
    DATE '2026-11-20',
    DATE '2026-12-20',
    'Francisco Morazán',
    '18 municipios de Francisco Morazán',
    '[{"name":"FARECOH","url":"/"},{"name":"SECAPPH"},{"name":"Somos Cultura"},{"name":"Navidad en mi Pueblo"}]'::jsonb,
    'published',
    true
  ) RETURNING id INTO p;

  INSERT INTO public.project_groups (project_id, slug, name, description, sort_order) VALUES
    (p, 'big-band', 'Big Band', NULL, 1),
    (p, 'trio-jazz-latin-jazz', 'Trío Jazz / Latin Jazz', NULL, 2),
    (p, 'arpas-en-armonia', 'Arpas en Armonía', 'Ensamble de arpas.', 3),
    (p, 'grupo-de-rock', 'Grupo de Rock', NULL, 4);
  SELECT id INTO g_big FROM public.project_groups WHERE project_id = p AND slug = 'big-band';
  SELECT id INTO g_trio FROM public.project_groups WHERE project_id = p AND slug = 'trio-jazz-latin-jazz';
  SELECT id INTO g_arpas FROM public.project_groups WHERE project_id = p AND slug = 'arpas-en-armonia';

  -- Solo municipios con fecha, agrupación y hora definidas en la calendarización.
  INSERT INTO public.project_municipalities (project_id, slug, name) VALUES
    (p, 'distrito-central', 'Distrito Central'),
    (p, 'santa-lucia', 'Santa Lucía'),
    (p, 'valle-de-angeles', 'Valle de Ángeles'),
    (p, 'santa-ana', 'Santa Ana'),
    (p, 'ojojona', 'Ojojona'),
    (p, 'tatumbla', 'Tatumbla'),
    (p, 'san-ignacio', 'San Ignacio'),
    (p, 'san-juancito', 'San Juancito'),
    (p, 'cantarranas', 'Cantarranas'),
    (p, 'jalaca', 'Jalaca');

  -- Fuentes, en orden de prioridad: invitación oficial > calendarización > documento de planificación.
  -- Horas sin a. m./p. m. se registran tal como vienen en la calendarización.
  -- Estado «programada»: el equipo confirma desde el admin si se realizó.
  INSERT INTO public.project_activities (project_id, municipality_id, group_id, title, activity_date, activity_time, venue, status, notes)
  SELECT p, m.id, v.group_id, v.title, v.activity_date, v.activity_time, v.venue, v.status, v.notes
  FROM (VALUES
    ('distrito-central', NULL::uuid, 'Inauguración Villa Navideña Chiminike', DATE '2026-11-20', '6:30 p. m.', 'Chiminike', 'scheduled', 'Agrupación según calendarización: Latin Band.'),
    ('santa-lucia', g_trio, NULL, DATE '2026-11-27', '6:00 p. m.', 'Plaza del parque', 'scheduled', 'Hora y lugar según la invitación oficial (la calendarización indicaba 3:00, Villa Navideña).'),
    ('valle-de-angeles', g_trio, NULL, DATE '2026-12-01', '6:00 p. m.', 'Plaza Otop', 'scheduled', 'Con la participación de Gaby Monzel.'),
    ('valle-de-angeles', g_big, NULL, DATE '2026-12-04', '6:00 p. m.', 'Plaza Otop', 'cancelled', 'Presentación cancelada.'),
    ('santa-ana', g_big, NULL, DATE '2026-12-05', '10:00', NULL, 'scheduled', NULL),
    ('ojojona', g_big, NULL, DATE '2026-12-05', '5:00', NULL, 'scheduled', NULL),
    ('distrito-central', g_trio, NULL, DATE '2026-12-05', '7:00', 'Iglesia La Guadalupe', 'scheduled', NULL),
    ('tatumbla', g_trio, NULL, DATE '2026-12-08', '5:00', 'Iglesia Católica', 'scheduled', 'Hora según calendarización (el documento de planificación indicaba 7:30 p. m.).'),
    ('san-ignacio', g_big, NULL, DATE '2026-12-12', '4:00', 'Kiosco del parque municipal', 'scheduled', NULL),
    ('san-juancito', g_arpas, NULL, DATE '2026-12-13', '10:00', NULL, 'scheduled', NULL),
    ('cantarranas', g_arpas, NULL, DATE '2026-12-13', '3:00', NULL, 'scheduled', NULL),
    ('jalaca', g_big, NULL, DATE '2026-12-18', '5:00', NULL, 'scheduled', NULL)
  ) AS v(municipality, group_id, title, activity_date, activity_time, venue, status, notes)
  JOIN public.project_municipalities m ON m.project_id = p AND m.slug = v.municipality;
END;
$$;
