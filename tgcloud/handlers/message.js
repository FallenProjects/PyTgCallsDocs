import { api, cache } from 'sdk';
import { escapeHtml } from '../lib/format.js';
import { getCatalog } from '../lib/store.js';

const COMMAND_RE = /^\/([a-zA-Z0-9_]+)(?:@([a-zA-Z0-9_]+))?(?:\s+([\s\S]*))?$/;

async function getBotUsername() {
  const cached = await cache.get('bot_username');
  if (cached) return cached;

  const me = await api.getMe();
  const username = me.username ?? '';
  if (username) {
    await cache.set('bot_username', username, { ttl: 3600 });
  }
  return username;
}

export default async function (message) {
  const text = message?.text;
  if (!text) return;

  const match = text.match(COMMAND_RE);
  if (!match) return;

  const command = match[1].toLowerCase();
  const args = (match[3] ?? '').trim();

  if (command === 'start') {
    const username = await getBotUsername();
    const escaped = escapeHtml(username);

    if (args === 'inline_help') {
      await api.sendMessage({
        chat_id: message.chat.id,
        parse_mode: 'HTML',
        text: `<b>Link documentation in a message</b>\n\nWrap a page name in plus signs: <code>@${escaped} Read +Quick Start+ before using +Play+.</code>\n\nChoose a result to insert the message with links.`,
      });
      return;
    }

    await api.sendMessage({
      chat_id: message.chat.id,
      parse_mode: 'HTML',
      text: `<b>PyTgCalls documentation</b>\n\nSearch with <code>@${escaped} play</code> or insert a linked message with <code>@${escaped} Try +Play+.</code>\n\nUse <code>#123</code> for a PyTgCalls issue or <code>nt#123</code> for an NTgCalls issue.\n\n<a href="https://pytgcalls.github.io/">Open the full documentation</a>`,
    });
    return;
  }

  if (command === 'ping') {
    const catalog = await getCatalog();
    await api.sendMessage({
      chat_id: message.chat.id,
      text: `Pong! · ${catalog.entries.length} docs (ref: ${catalog.ref})`,
    });
  }
}
