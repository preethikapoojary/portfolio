export function slugifyHeading(text) {
  return String(text || '')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, 'and')
    .replace(/&[a-z0-9#]+;/gi, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildContentAndToc(html) {
  if (!html) return { htmlWithIds: '', autoToc: [] };
  const used = new Map();
  const autoToc = [];

  const htmlWithIds = String(html).replace(
    /<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi,
    (full, levelStr, attrs, inner) => {
      const level = Number(levelStr);
      const plainLabel = inner
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .trim();
      if (!plainLabel) return full;

      const existingIdMatch = attrs.match(/\sid=["']([^"']+)["']/i);
      let id = existingIdMatch
        ? existingIdMatch[1]
        : slugifyHeading(plainLabel) || `section-${autoToc.length + 1}`;
      const count = used.get(id) || 0;
      used.set(id, count + 1);
      if (!existingIdMatch && count > 0) {
        id = `${id}-${count + 1}`;
      }

      autoToc.push({ id, label: plainLabel, level });
      if (existingIdMatch) return full;
      return `<h${level}${attrs} id="${id}">${inner}</h${level}>`;
    }
  );

  return { htmlWithIds, autoToc };
}
