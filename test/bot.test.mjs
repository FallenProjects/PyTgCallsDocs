import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

import { searchEntries, selectedContent } from '../tgcloud/lib/catalog.js';
import { entryKeyboard, renderEntry, renderView, richMessage } from '../tgcloud/lib/format.js';
import { issueResults, linkedResults } from '../tgcloud/lib/inline.js';
import { shortcutResults } from '../tgcloud/lib/shortcuts.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs.json'), 'utf8'));

test('catalog loads and searches entries', () => {
  assert.ok(catalog.ref.length > 0);
  assert.ok(catalog.entries.length >= 100);

  const results = searchEntries(catalog.entries, 'create remove block', 5);
  assert.ok(results.length > 0);
  assert.equal(results[0].title, 'Create Remove Block');
});

test('all entries and views render valid Bot API Rich HTML within limits', () => {
  for (const entry of catalog.entries) {
    const langs = entry.languages?.length ? entry.languages.map((l) => l.id) : [''];
    for (const lang of langs) {
      const { content } = selectedContent(entry, lang);
      const views = ['main'];
      if (content.example) views.push('example');
      for (let i = 0; i < (content.sections?.length ?? 0); i++) {
        views.push(`s${i}`);
      }

      for (const view of views) {
        const html = renderView(entry, view, lang);
        assert.ok(html.length > 0, `empty render for ${entry.path} (${view}, ${lang})`);
        assert.ok(
          html.length <= 32768,
          `exceeded 32768 chars (${html.length}) for ${entry.path} (${view}, ${lang})`,
        );

        const msg = richMessage(html);
        assert.equal(msg.rich_message.html, html);

        const kb = entryKeyboard(entry, view, lang);
        for (const row of kb.inline_keyboard) {
          for (const btn of row) {
            if (btn.callback_data) {
              assert.ok(
                Buffer.byteLength(btn.callback_data, 'utf8') <= 64,
                `callback_data > 64 bytes: ${btn.callback_data}`,
              );
            }
          }
        }
      }
    }
  }
});

test('renderEntry preserves rich HTML for Proxy, Filters, and Examples guides', () => {
  const proxies = catalog.entries.find((e) => e.path === '/PyTgCalls/Using Proxies.xml');
  assert.ok(proxies);
  const proxiesHtml = renderEntry(proxies, '');
  assert.ok(proxiesHtml.includes('<details><summary>Full guide</summary>'));
  assert.ok(proxiesHtml.includes('<h2>How it works</h2>'));
  assert.ok(proxiesHtml.includes('<ol><li>'));

  const examples = catalog.entries.find((e) => e.path === '/PyTgCalls/Examples.xml');
  assert.ok(examples);
  const examplesHtml = renderEntry(examples, '');
  assert.ok(examplesHtml.includes('<table bordered striped compact>'));
  assert.ok(examplesHtml.includes('additional_ffmpeg_parameters'));
});

test('inline linked terms, issues, and shortcuts work', () => {
  const { results, nextOffset } = linkedResults(
    catalog.entries,
    'Read +Quick Start+ before +Play+',
    '',
  );
  assert.ok(results.length > 0);
  assert.equal(nextOffset, '');
  assert.equal(results[0].title, 'Link documentation pages');
  assert.ok(results[0].input_message_content.message_text.includes('<a href="https://'));

  const issues = issueResults('check #123 and nt#456');
  assert.equal(issues.length, 3);
  assert.equal(issues[0].id, 'issue_pytgcalls_123');
  assert.equal(issues[1].id, 'issue_ntgcalls_123');
  assert.equal(issues[2].id, 'issue_ntgcalls_456');

  const shortcuts = shortcutResults('nohello');
  assert.equal(shortcuts.length, 1);
  assert.equal(shortcuts[0].id, 'shortcut_nohello');
});
