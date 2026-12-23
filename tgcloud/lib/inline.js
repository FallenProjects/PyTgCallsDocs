import { searchEntries } from './catalog.js';
import { escapeHtml } from './format.js';

export const LINKED_TERM_RE = /\+([^+\n]+)\+/;
const LINKED_TERM_GLOBAL_RE = /\+([^+\n]+)\+/g;
const ISSUE_NUMBER_RE = /(?:^|\s)(nt)?#([0-9]+)\b/g;

function shortHashHex(str) {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

function linkOptions(entries, term) {
  const found = searchEntries(entries, term);
  const lower = term.toLowerCase();
  const exact = [];
  const titles = [];

  for (const entry of found) {
    if (entry.title.toLowerCase() === lower) {
      exact.push(entry);
    }
    if (entry.title.toLowerCase().includes(lower)) {
      titles.push(entry);
    }
  }

  if (exact.length > 0) return exact;
  if (titles.length > 0) return titles;
  return found;
}

function linkChoices(entries, matches) {
  const options = [];
  let count = 1n;
  for (const match of matches) {
    const term = match[1].trim();
    let opts = linkOptions(entries, term);
    if (opts.length === 0) {
      opts = [null];
    }
    options.push(opts);
    count *= BigInt(opts.length);
  }
  return { options, count };
}

function linkSelection(options, index) {
  const selected = new Array(options.length);
  let remaining = index;
  for (let i = options.length - 1; i >= 0; i--) {
    const len = BigInt(options[i].length);
    const digit = Number(remaining % len);
    remaining = remaining / len;
    selected[i] = options[i][digit];
  }
  return selected;
}

function linkedMessage(query, matches, selected) {
  let message = '';
  const descParts = [];
  let start = 0;

  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];
    const entry = selected[i];
    message += escapeHtml(query.slice(start, match.index));

    if (entry === null) {
      message += escapeHtml(match[0]);
      descParts.push(`No match: ${match[1].trim()}`);
    } else {
      message += `<a href="${escapeHtml(entry.url)}">${escapeHtml(match[1])}</a>`;
      descParts.push(`${entry.title} (${entry.library})`);
    }
    start = match.index + match[0].length;
  }

  message += escapeHtml(query.slice(start));
  return { message, description: descParts.join(' · ') };
}

export function linkedResults(entries, query, offset, additional = []) {
  if (query.length > 3000) {
    return { results: [], nextOffset: '' };
  }

  const matches = [...query.matchAll(LINKED_TERM_GLOBAL_RE)];
  if (matches.length === 0) {
    return { results: [], nextOffset: '' };
  }

  const { options, count: linkCount } = linkChoices(entries, matches);
  const total = linkCount + BigInt(additional.length);

  let index = 0n;
  if (offset && /^[0-9]+$/.test(offset)) {
    const parsed = BigInt(offset);
    if (parsed >= 0n && parsed < total) {
      index = parsed;
    }
  }

  const results = [];
  while (results.length < 40 && index < total) {
    if (index >= linkCount) {
      const extraIndex = Number(index - linkCount);
      results.push(additional[extraIndex]);
    } else {
      const selected = linkSelection(options, index);
      const { message, description } = linkedMessage(query, matches, selected);
      const noPages = selected.every((entry) => entry === null);
      results.push({
        type: 'article',
        id: `linked_${shortHashHex(`${query}:${index}`)}`,
        title: noPages ? 'No matching documentation pages' : 'Link documentation pages',
        description,
        input_message_content: {
          message_text: message,
          parse_mode: 'HTML',
          link_preview_options: { is_disabled: true },
        },
      });
    }
    index += 1n;
  }

  return {
    results,
    nextOffset: index < total ? index.toString() : '',
  };
}

export function issueResults(query) {
  const results = [];
  const seen = new Set();

  for (const match of query.matchAll(ISSUE_NUMBER_RE)) {
    const repos = match[1] === 'nt' ? ['ntgcalls'] : ['pytgcalls', 'ntgcalls'];
    const num = match[2];

    for (const repo of repos) {
      const id = `${repo}_${num}`;
      if (seen.has(id)) continue;
      seen.add(id);

      const title = `[${repo}] Issue or PR #${num}`;
      const link = `https://github.com/pytgcalls/${repo}/issues/${num}`;
      results.push({
        type: 'article',
        id: `issue_${id}`,
        title,
        input_message_content: {
          message_text: `<a href="${link}">${escapeHtml(title)}</a>`,
          parse_mode: 'HTML',
        },
      });
    }
  }

  return results;
}
