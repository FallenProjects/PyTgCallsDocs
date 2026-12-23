import { api } from 'sdk';
import { searchEntries } from '../lib/catalog.js';
import { entryKeyboard, renderEntry, richMessage } from '../lib/format.js';
import { issueResults, LINKED_TERM_RE, linkedResults } from '../lib/inline.js';
import { shortcutResults } from '../lib/shortcuts.js';
import { getCatalog } from '../lib/store.js';

function browseRank(entry) {
  switch (entry.title) {
    case 'Quick Start':
      return 0;
    case 'Install Guide':
      return 1;
    case 'Changelogs':
      return 2;
    case 'Examples':
      return 3;
  }
  return entry.kind === 'guide' ? 4 : 5;
}

function browseEntries(entries) {
  return [...entries].sort((a, b) => {
    const rankDiff = browseRank(a) - browseRank(b);
    if (rankDiff !== 0) return rankDiff;
    if (a.title !== b.title) return a.title < b.title ? -1 : 1;
    return a.path < b.path ? -1 : a.path > b.path ? 1 : 0;
  });
}

function inlinePage(total, offset) {
  let start = Number.parseInt(offset, 10);
  if (!Number.isInteger(start) || start < 0 || start >= total) {
    start = 0;
  }
  const end = Math.min(start + 40, total);
  const next = end < total ? String(end) : '';
  return { start, end, next };
}

export default async function (inlineQuery) {
  const q = (inlineQuery.query ?? '').trim();
  const catalog = await getCatalog();

  if (LINKED_TERM_RE.test(q)) {
    const additional = q.includes('#') ? issueResults(q) : [];
    const { results, nextOffset } = linkedResults(
      catalog.entries,
      q,
      inlineQuery.offset,
      additional,
    );
    await api.answerInlineQuery({
      inline_query_id: inlineQuery.id,
      results,
      cache_time: 300,
      ...(nextOffset ? { next_offset: nextOffset } : {}),
      button: {
        text: 'How to link pages',
        start_parameter: 'inline_help',
      },
    });
    return;
  }

  const special = [];
  if (q.includes('#')) {
    special.push(...issueResults(q));
  }
  special.push(...shortcutResults(q));

  const entries = q === '' ? browseEntries(catalog.entries) : searchEntries(catalog.entries, q);
  const { start, end, next } = inlinePage(special.length + entries.length, inlineQuery.offset);

  const results = [];
  for (let i = start; i < end && i < special.length; i++) {
    results.push(special[i]);
  }
  for (let i = Math.max(start, special.length); i < end; i++) {
    const entry = entries[i - special.length];
    results.push({
      type: 'article',
      id: `doc_${entry.id}`,
      title: `[${entry.library}] ${entry.title}`,
      description: entry.preview ?? '',
      input_message_content: richMessage(renderEntry(entry, '')),
      reply_markup: entryKeyboard(entry, 'main', ''),
    });
  }

  const params = {
    inline_query_id: inlineQuery.id,
    results,
    cache_time: 300,
  };
  if (next) {
    params.next_offset = next;
  }
  if (q.includes('+')) {
    params.button = {
      text: 'How to link pages',
      start_parameter: 'inline_help',
    };
  }

  await api.answerInlineQuery(params);
}
