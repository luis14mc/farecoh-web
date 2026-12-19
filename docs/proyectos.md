# Módulo de proyectos (micrositios de campaña)

Primer uso: **Navidad de Paz, Arte y Esperanza** (`/proyectos/navidad-de-paz-arte-y-esperanza`).
El módulo es genérico: cualquier campaña futura se crea con los mismos datos y pantallas.

## Guía para el equipo de comunicación

Entra a **Admin › Proyectos** (roles Super administrador y Gestor de eventos).

### Publicar una nota de prensa
1. Pestaña **Noticias › Nueva nota de prensa**.
2. Escribe título, resumen (aparece al compartir en WhatsApp/Facebook) y contenido. La barra tiene subtítulos, negritas, listas, citas, enlaces e insertar fotos. Revisa con **Vista previa**.
3. En **Actividad relacionada** elige el municipio y la presentación.
4. Sube las fotos en **Galería fotográfica** (puedes arrastrar varias a la vez). La primera queda como portada; cambia la portada con la estrella. Agrega descripción y crédito a cada foto.
5. Agrega los enlaces a las publicaciones en redes, si los hay.
6. **Guardar borrador** → **Vista previa** (abre la nota como la verá el público, solo visible para el staff) → **Publicar**.

No se puede publicar una nota que aún tenga texto `[Completar…]`.

### Mantener la agenda
- Pestaña **Agenda**: cambia el estado desde la lista (Próxima, Realizada, Reprogramada, Cancelada).
- Una presentación pasada que nadie marcó aparece en el sitio como **«Por confirmar»**, nunca como realizada.
- Al marcar **Realizada** puedes registrar personas beneficiadas y artistas. **Solo cifras validadas**: se suman en «Resultados registrados» del micrositio.
- Sube el **arte oficial de invitación** y el enlace de **Google Maps** en «Editar».
- Las **notas internas** no se publican.

### Otras pestañas
- **Fotos**: todas las imágenes del proyecto, con filtros, descripción y crédito.
- **Proyecto**: textos, periodo, imagen principal, alcance previsto (meta, no resultado) e **instituciones con sus logotipos oficiales**.
- **Agrupaciones** y **Municipios**: catálogo. Registra solo municipios confirmados.

### Fotos
- JPG, PNG o WebP, hasta 20 MB cada una. Desde el iPhone, Safari convierte las fotos HEIC a JPEG al subirlas; si el sistema rechaza una HEIC, cambia en Ajustes › Cámara › Formatos a «Más compatible».
- Se corrige la orientación, se optimizan (WebP, máx. 2000 px + miniatura de 640 px) y **se elimina la ubicación GPS y demás metadatos**.

## Notas técnicas

| Pieza | Ubicación |
|---|---|
| Esquema | `database/migrations/0005_projects.sql` (projects, project_groups, project_municipalities, project_activities, project_posts, project_media) |
| Datos iniciales | `database/seeds/project_navidad_de_paz.sql` + `scripts/seed.ts` (invitaciones y cobertura de Santa Lucía en `database/seeds/assets/`). Solo corren al **crear** el proyecto; nunca reponen lo editado o borrado. |
| Validación (pura, con tests) | `src/services/projects/validation.ts` |
| Markdown seguro | `src/services/projects/markdown.ts` — escapa todo; solo imágenes propias `/media/<uuid>`; enlaces http(s)/mailto/relativos. |
| Imágenes | `src/services/projects/image.ts` (sharp) y `src/pages/media/[id].ts` (`?s=thumb`, `?f=jpg` para Open Graph; caché inmutable). |
| Datos | `src/services/projects/repository.ts` — transacciones, auditoría en `audit_logs`, indicadores calculados solo con actividades `done`. |
| API admin | `/api/admin/projects` y `/api/admin/projects/:id/{groups,municipalities,activities,posts,media}/:itemId` — protegida por el middleware (`/admin/projects`) y `checkOrigin` de Astro. |
| Páginas públicas | `src/pages/proyectos/**` con componentes en `src/components/projects/`. Tipografías Montserrat + Playfair Display y paleta de campaña solo dentro de `.pj`. |
| Vista previa | `?vista-previa=1` muestra borradores solo a staff con acceso a `/admin/projects`; las páginas en borrador llevan `noindex`. |
| SEO | Títulos/descripciones por página, `Project`, `MusicEvent` (agenda), `NewsArticle` (notas), migas de pan y entradas en `sitemap.xml`. |

**Parches de contenido:** para cargar material nuevo en un proyecto que ya existe en producción (p. ej. fotos enviadas por el equipo), se agrega una entrada a `CONTENT_PATCHES` en `scripts/seed.ts`. Cada parche se aplica una sola vez por base (tabla `content_patches`) al arrancar el contenedor. Lo normal es subir el contenido desde el admin; los parches son para cargas preparadas por desarrollo.

**Almacenamiento:** el disco de Railway es efímero, por eso las imágenes viven en PostgreSQL (`BYTEA`). Una nota con 15 fotos ocupa ~3 MB. Si el volumen crece mucho, migrar `project_media` a un bucket (Cloudflare R2/S3) cambiando solo `insertMedia`/`getMediaBinary`.

**Pendiente (fases 3 y 4):** páginas por municipio (`/municipios/[slug]`), galería general por municipio, mapa interactivo de Francisco Morazán (los municipios ya admiten latitud y longitud) y memoria final del proyecto.

## Sitio en inglés (/en)

- Todo el sitio público existe en inglés bajo `/en/...` (por ejemplo `/en/programas`, `/en/proyectos/navidad-de-paz-arte-y-esperanza`). El switch **ES | EN** del menú cambia entre la misma página en ambos idiomas.
- **Textos fijos** (menú, páginas institucionales, botones): están en el código con `tr(lang, "español", "English")` y, para los datos institucionales, en `src/data/farecoh.en.ts`.
- **Contenido del admin** (proyectos, notas, agenda, agrupaciones, fotos y eventos): cada formulario tiene una sección **Versión en inglés**. Si un campo en inglés queda vacío, la página en inglés muestra el texto en español; las notas sin traducir muestran un aviso «available in Spanish only».
- **Cómo funciona**: el middleware atiende `/en/...` con las mismas páginas (`Astro.locals.lang = "en"`) y antepone `/en` a los enlaces internos del HTML. Los enlaces marcados con `data-keep-href` (switch de idioma, `hreflang`) no se tocan. El sitemap y las etiquetas `hreflang` publican ambas versiones.
- La traducción del contenido ya cargado está en `scripts/english-content.ts` (content patch `2026-12-19-contenido-en-ingles`): solo llena campos vacíos y nunca sobrescribe lo editado en el admin.
