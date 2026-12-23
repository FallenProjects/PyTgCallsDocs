import { syncDocsFromUrl } from '../lib/sync.js';

export default async function (input) {
  const result = await syncDocsFromUrl(input?.url);
  console.log(`Synced ${result.count} docs (ref: ${result.ref})`);
  return result;
}
