const BLOCK_SEPARATORS = /<(?:br|hr\/|\/li|\/ul|\/ol|\/h2|\/h3|\/pre|\/blockquote|\/th|\/td)>/gi;
const HTML_TAGS = /<[^>]*>/g;

/**
 * Strip HTML tags and decode common entities to plain text for search indexing.
 */
export function plainText(value) {
  if (!value) return '';
  return value
    .replace(BLOCK_SEPARATORS, ' ')
    .replace(HTML_TAGS, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Return the selected language variant's content and resolved language ID.
 */
export function selectedContent(entry, language) {
  const languages = entry.languages ?? [];
  if (languages.length === 0) {
    return { content: entry.content ?? {}, language: '' };
  }
  const found = languages.find((variant) => variant.id === language);
  if (found) {
    return { content: found.content, language: found.id };
  }
  return { content: languages[0].content, language: languages[0].id };
}

/**
 * Search documentation entries using relevance scoring.
 */
export function searchEntries(entries, query, limit = entries.length) {
  const q = (query ?? '').trim().toLowerCase();
  if (!q || limit <= 0) return [];

  const matches = [];
  for (const entry of entries) {
    const title = entry.title.toLowerCase();
    let score = 0;
    if (title === q) {
      score = 100;
    } else if (title.startsWith(q)) {
      score = 70;
    } else if (title.includes(q)) {
      score = 50;
    }

    if (entry.path.toLowerCase().includes(q)) {
      score += 20;
    }
    if ((entry.preview ?? '').toLowerCase().includes(q)) {
      score += 10;
    }

    const parts = [];
    if (entry.content) parts.push(entry.content);
    if (entry.languages) {
      for (const lang of entry.languages) {
        parts.push(lang.content);
      }
    }

    let foundSignature = false;
    let foundItem = false;
    for (const part of parts) {
      if (plainText(part.signature).toLowerCase().includes(q)) {
        foundSignature = true;
      }
      if (plainText(part.notes).toLowerCase().includes(q)) {
        foundItem = true;
      }
      for (const section of part.sections ?? []) {
        for (const item of section.items ?? []) {
          const combined = `${plainText(item.name)} ${plainText(item.description)}`.toLowerCase();
          if (combined.includes(q)) {
            foundItem = true;
          }
        }
      }
    }

    if (foundSignature) score += 10;
    if (foundItem) score += 5;

    if (score > 0) {
      matches.push({ entry, score });
    }
  }

  matches.sort((a, b) => {
    if (a.score === b.score) {
      return a.entry.path < b.entry.path ? -1 : a.entry.path > b.entry.path ? 1 : 0;
    }
    return b.score - a.score;
  });

  return matches.slice(0, limit).map((m) => m.entry);
}
