/**
 * Markdown mínimo y seguro para notas de prensa.
 * Todo el texto se escapa; solo se generan las etiquetas que produce este parser.
 *
 * Soporta: ## y ### títulos, párrafos, **negrita**, *cursiva*, [enlaces](https://…),
 * listas (- / 1.), > citas, --- separador e imágenes propias ![texto](/media/<uuid>).
 */

const escape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

function safeHref(raw: string): string | null {
  const href = raw.trim();
  if (/^\/(?!\/)[\w\-./#?=&%]*$/.test(href)) return href;
  try {
    const url = new URL(href);
    if (url.protocol === "https:" || url.protocol === "http:" || url.protocol === "mailto:") return url.toString();
  } catch {
    /* enlace inválido */
  }
  return null;
}

function inline(text: string): string {
  let html = escape(text);
  // Enlaces [texto](url): el texto ya está escapado; la URL se valida.
  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_match, label: string, rawHref: string) => {
    const href = safeHref(rawHref.replace(/&amp;/g, "&"));
    if (!href) return label;
    const external = /^https?:/.test(href);
    return `<a href="${escape(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${label}</a>`;
  });
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  return html;
}

const IMAGE = /^!\[([^\]]*)\]\(\/media\/([0-9a-f-]{36})\)$/i;

export function renderMarkdown(source: string): string {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  let paragraph: string[] = [];
  let list: { type: "ul" | "ol"; items: string[] } | null = null;
  let quote: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length) out.push(`<p>${paragraph.map(inline).join("<br>")}</p>`);
    paragraph = [];
  };
  const flushList = () => {
    if (list) out.push(`<${list.type}>${list.items.map((item) => `<li>${inline(item)}</li>`).join("")}</${list.type}>`);
    list = null;
  };
  const flushQuote = () => {
    if (quote.length) out.push(`<blockquote><p>${quote.map(inline).join("<br>")}</p></blockquote>`);
    quote = [];
  };
  const flushAll = () => {
    flushParagraph();
    flushList();
    flushQuote();
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const trimmed = line.trim();
    if (!trimmed) {
      flushAll();
      continue;
    }
    let match: RegExpMatchArray | null;
    if ((match = trimmed.match(/^(#{2,3})\s+(.+)$/))) {
      flushAll();
      const level = match[1].length;
      out.push(`<h${level}>${inline(match[2])}</h${level}>`);
    } else if (/^-{3,}$/.test(trimmed)) {
      flushAll();
      out.push("<hr>");
    } else if ((match = trimmed.match(IMAGE))) {
      flushAll();
      const alt = escape(match[1]);
      const id = match[2].toLowerCase();
      out.push(
        `<figure><img src="/media/${id}" alt="${alt}" loading="lazy" decoding="async">${alt ? `<figcaption>${alt}</figcaption>` : ""}</figure>`,
      );
    } else if ((match = trimmed.match(/^>\s?(.*)$/))) {
      flushParagraph();
      flushList();
      quote.push(match[1]);
    } else if ((match = trimmed.match(/^[-*]\s+(.+)$/))) {
      flushParagraph();
      flushQuote();
      if (list?.type !== "ul") flushList();
      list ??= { type: "ul", items: [] };
      list.items.push(match[1]);
    } else if ((match = trimmed.match(/^\d+[.)]\s+(.+)$/))) {
      flushParagraph();
      flushQuote();
      if (list?.type !== "ol") flushList();
      list ??= { type: "ol", items: [] };
      list.items.push(match[1]);
    } else {
      flushList();
      flushQuote();
      paragraph.push(trimmed);
    }
  }
  flushAll();
  return out.join("\n");
}

/** Texto plano para resúmenes y metadatos. */
export function markdownToText(source: string, max = 200): string {
  const text = source
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…` : text;
}
