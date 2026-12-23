import { db, fetch } from 'sdk';
import { eq } from 'sdk/db';
import { docEntries, docMeta } from '../schema.js';

export const DEFAULT_DOCS_URL =
  'https://raw.githubusercontent.com/FallenProjects/PyTgCallsDocs/master/docs.json';

const BATCH_SIZE = 25;

export async function syncDocsFromUrl(url = DEFAULT_DOCS_URL) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch docs.json (${res.status} ${res.statusText})`);
  }

  const catalog = await res.json();
  if (!catalog?.ref || !Array.isArray(catalog.entries) || catalog.entries.length === 0) {
    throw new Error('Invalid docs.json: missing ref or entries');
  }

  const incomingIds = new Set(catalog.entries.map((e) => e.id));
  const existingRows = await db.select({ id: docEntries.id }).from(docEntries).all();
  for (const row of existingRows) {
    if (!incomingIds.has(row.id)) {
      await db.delete(docEntries).where(eq(docEntries.id, row.id)).run();
    }
  }

  for (let i = 0; i < catalog.entries.length; i += BATCH_SIZE) {
    const batch = catalog.entries.slice(i, i + BATCH_SIZE).map((entry) => ({
      id: entry.id,
      path: entry.path,
      title: entry.title,
      library: entry.library,
      kind: entry.kind,
      description: entry.description ?? null,
      preview: entry.preview ?? null,
      url: entry.url,
      content: entry.content ?? null,
      languages: entry.languages ?? null,
    }));

    if (existingRows.length === 0) {
      await db.insert(docEntries).values(batch).run();
    } else {
      for (const row of batch) {
        await db
          .insert(docEntries)
          .values(row)
          .onConflictDoUpdate({
            target: docEntries.id,
            set: {
              path: row.path,
              title: row.title,
              library: row.library,
              kind: row.kind,
              description: row.description,
              preview: row.preview,
              url: row.url,
              content: row.content,
              languages: row.languages,
            },
          })
          .run();
      }
    }
  }

  const metaRows = [
    { key: 'ref', value: String(catalog.ref) },
    { key: 'count', value: String(catalog.entries.length) },
    { key: 'updated_at', value: new Date().toISOString() },
  ];
  for (const meta of metaRows) {
    await db
      .insert(docMeta)
      .values(meta)
      .onConflictDoUpdate({
        target: docMeta.key,
        set: { value: meta.value },
      })
      .run();
  }

  return {
    ref: catalog.ref,
    count: catalog.entries.length,
  };
}
