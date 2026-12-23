import { table, text, json } from 'sdk/db';

export const docEntries = table('doc_entries', {
  id: text('id').primaryKey(),
  path: text('path').notNull(),
  title: text('title').notNull(),
  library: text('library').notNull(),
  kind: text('kind').notNull(),
  description: text('description'),
  preview: text('preview'),
  url: text('url').notNull(),
  content: json('content'),
  languages: json('languages'),
});

export const docMeta = table('doc_meta', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});
