import { db } from 'sdk';
import { eq } from 'sdk/db';
import { docEntries, docMeta } from '../schema.js';
import { syncDocsFromUrl } from './sync.js';

let cachedCatalog = null;
let cachedAt = 0;
const CACHE_TTL_MS = 5 * 60 * 1000;

export async function getCatalog() {
  const now = Date.now();
  if (cachedCatalog && now - cachedAt < CACHE_TTL_MS) {
    return cachedCatalog;
  }

  let entries = await db.select().from(docEntries).all();
  if (entries.length === 0) {
    await syncDocsFromUrl();
    entries = await db.select().from(docEntries).all();
  }

  const refRow = await db.select().from(docMeta).where(eq(docMeta.key, 'ref')).get();
  const byId = new Map(entries.map((entry) => [entry.id, entry]));

  cachedCatalog = {
    ref: refRow?.value ?? 'unknown',
    entries,
    byId,
  };
  cachedAt = Date.now();
  return cachedCatalog;
}

export async function getEntryById(id) {
  if (cachedCatalog?.byId.has(id)) {
    return cachedCatalog.byId.get(id);
  }
  const row = await db.select().from(docEntries).where(eq(docEntries.id, id)).get();
  if (row) return row;

  const catalog = await getCatalog();
  return catalog.byId.get(id) ?? null;
}

export function invalidateCatalogCache() {
  cachedCatalog = null;
  cachedAt = 0;
}
