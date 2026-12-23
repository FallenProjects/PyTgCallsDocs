import { plainText, selectedContent } from './catalog.js';

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function richMessage(html) {
  return {
    rich_message: {
      html,
    },
  };
}

function onlineLink(entry) {
  return `<a href="${escapeHtml(entry.url)}">View online</a>`;
}

export function renderView(entry, view, language) {
  const { content } = selectedContent(entry, language);
  if (view === 'main') {
    return renderEntry(entry, language);
  }
  if (view === 'example') {
    if (content.example) {
      return renderExample(entry, content.example);
    }
    return '';
  }
  if (view.startsWith('s')) {
    const index = Number.parseInt(view.slice(1), 10);
    const sections = content.sections ?? [];
    if (Number.isInteger(index) && index >= 0 && index < sections.length) {
      return renderSection(entry, sections[index]);
    }
  }
  return '';
}

export function renderEntry(entry, language) {
  const { content } = selectedContent(entry, language);
  const parts = [];

  let header = `<b>${escapeHtml(entry.title)}</b> · ${escapeHtml(entry.library)}`;
  if (entry.kind !== 'guide') {
    header += ` ${escapeHtml(entry.kind)}`;
  }
  parts.push(header);

  if (entry.description) {
    if (
      entry.kind === 'changelog' ||
      (entry.kind === 'guide' && plainText(entry.description).length > 700)
    ) {
      parts.push(
        `<details><summary>Full ${escapeHtml(entry.kind)}</summary>${entry.description}</details>`,
      );
    } else {
      parts.push(entry.description);
    }
  }

  if (content.signature) {
    parts.push(content.signature);
  }
  if (content.notes) {
    parts.push(content.notes);
  }
  parts.push(onlineLink(entry));

  return parts.join('<br><br>');
}

export function renderExample(entry, example) {
  return `<b>${escapeHtml(entry.title)} · example</b><br><br><pre><code class="language-${escapeHtml(example.language)}">${escapeHtml(example.code)}</code></pre><br><br>${onlineLink(entry)}`;
}

export function renderSection(entry, section) {
  let body = '<ul>';
  const isParams = (section.title ?? '').toLowerCase() === 'parameters';

  for (const item of section.items ?? []) {
    const name = (item.name ?? '').trim();
    const description = (item.description ?? '').trim();
    if (!name && !description) continue;

    body += '<li>';
    if (name) {
      body += name;
    }
    if (description) {
      if (name) {
        body += isParams ? ': ' : '<br>';
      }
      body += description;
    }
    body += '</li>';
  }
  body += '</ul>';

  let text = `<b>${escapeHtml(entry.title)} · ${escapeHtml(section.title)}</b><br><br>`;
  if (plainText(body).length > 700) {
    text += `<details><summary>Full ${escapeHtml((section.title ?? '').toLowerCase())}</summary>${body}</details>`;
  } else {
    text += body;
  }
  text += `<br><br>${onlineLink(entry)}`;
  return text;
}

function callbackButton(label, view, id, language) {
  const data = language ? `${view}:${id}:${language}` : `${view}:${id}`;
  return { text: label, callback_data: data };
}

export function entryKeyboard(entry, view, language) {
  const { content, language: selected } = selectedContent(entry, language);
  const inline_keyboard = [];

  const languages = entry.languages ?? [];
  if (languages.length > 1) {
    const row = [];
    for (const variant of languages) {
      const label = variant.id === selected ? `• ${variant.label}` : variant.label;
      let targetView = view;
      if (view.startsWith('s')) {
        const index = Number.parseInt(view.slice(1), 10);
        const sections = variant.content?.sections ?? [];
        if (index >= sections.length) {
          targetView = 'main';
        }
      }
      row.push(callbackButton(label, targetView, entry.id, variant.id));
    }
    inline_keyboard.push(row);
  }

  const buttons = [];
  if (view !== 'main') {
    buttons.push(callbackButton('Overview', 'main', entry.id, selected));
  }
  if (content.example && view !== 'example') {
    buttons.push(callbackButton('Example', 'example', entry.id, selected));
  }
  const sections = content.sections ?? [];
  for (let i = 0; i < sections.length; i++) {
    const sectionView = `s${i}`;
    if (view === sectionView) continue;
    let label = (sections[i].title ?? '').trim() || 'Details';
    if ([...label].length > 24) {
      label = [...label].slice(0, 24).join('') + '…';
    }
    buttons.push(callbackButton(label, sectionView, entry.id, selected));
  }
  buttons.push({ text: '🌐 Docs', url: entry.url });

  for (let i = 0; i < buttons.length; i += 2) {
    inline_keyboard.push(buttons.slice(i, i + 2));
  }

  return { inline_keyboard };
}
