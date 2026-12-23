import { api, BotApiError } from 'sdk';
import { entryKeyboard, renderView, richMessage } from '../lib/format.js';
import { getEntryById } from '../lib/store.js';

const CALLBACK_DATA_RE = /^(main|example|s[0-9]+):([0-9a-f]{16})(?::([a-z0-9_]+))?$/;

export default async function (callbackQuery) {
  if (!callbackQuery.inline_message_id || !callbackQuery.data) {
    await api.answerCallbackQuery({
      callback_query_id: callbackQuery.id,
      text: 'Invalid action',
    });
    return;
  }

  const match = callbackQuery.data.match(CALLBACK_DATA_RE);
  if (!match) {
    await api.answerCallbackQuery({
      callback_query_id: callbackQuery.id,
      text: 'Invalid action',
    });
    return;
  }

  const [, view, id, language = ''] = match;
  const entry = await getEntryById(id);
  if (!entry) {
    await api.answerCallbackQuery({
      callback_query_id: callbackQuery.id,
      text: 'Page unavailable',
    });
    return;
  }

  const text = renderView(entry, view, language);
  if (!text) {
    await api.answerCallbackQuery({
      callback_query_id: callbackQuery.id,
      text: 'Section unavailable',
    });
    return;
  }

  try {
    await api.editMessageText({
      inline_message_id: callbackQuery.inline_message_id,
      ...richMessage(text),
      reply_markup: entryKeyboard(entry, view, language),
    });
  } catch (e) {
    if (
      e instanceof BotApiError &&
      e.code === 400 &&
      e.description?.toLowerCase().includes('message is not modified')
    ) {
      // No-op when the user taps the already-active tab.
    } else {
      console.error('edit inline page failed', entry.path, view, e);
      await api.answerCallbackQuery({
        callback_query_id: callbackQuery.id,
        text: 'Unable to update this page',
      });
      return;
    }
  }

  await api.answerCallbackQuery({
    callback_query_id: callbackQuery.id,
  });
}
